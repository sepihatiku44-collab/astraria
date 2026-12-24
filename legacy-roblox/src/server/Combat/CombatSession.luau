--!strict
-- CombatSession: the real fight of one player. It decides hits, damage, HP, energy,
-- cooldowns and deaths. The client only asks for actions and shows the result.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local CombatConfig = require(Astraria.Config.CombatConfig)
local HeroConfig = require(Astraria.Config.HeroConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local SkillConfig = require(Astraria.Config.SkillConfig)
local Collision = require(Astraria.Shared.Collision)
local CombatMath = require(Astraria.Shared.CombatMath)
local PlayerBody = require(Astraria.Shared.PlayerBody)
local EnemyBrain = require(script.Parent.EnemyBrain)
local MovementGuard = require(script.Parent.MovementGuard)

type PendingHit = { Time: number, Skill: SkillConfig.Skill, Multiplier: number, Facing: number }
type Projectile = {
	Id: number, Skill: SkillConfig.Skill, Multiplier: number,
	X: number, Y: number, Facing: number, Travelled: number,
}

local CombatSession = {}
CombatSession.__index = CombatSession

function CombatSession.new(map: any, heroKey: string, random: Random)
	local hero = HeroConfig[heroKey]
	local start = map.Checkpoints[1]
	local runSpeed = MovementConfig.RunSpeed * hero.SPD / 100
	local x = start.X - MovementConfig.BodyWidth / 2
	local y = start.Y - MovementConfig.BodyHeight

	local self = setmetatable({
		Map = map,
		Hero = hero,
		Random = random,
		Time = 0,
		Guard = MovementGuard.new(map, x, y, runSpeed),
		Facing = 1,
		LastOrder = 0,
		LastCorrection = -math.huge,

		HP = hero.HP,
		Energy = 0,
		Alive = true,
		RespawnAt = 0,
		InvulnerableUntil = 0,
		ReadyAt = {} :: { [string]: number },
		ComboIndex = 0,
		LastAttackTime = -math.huge,

		Enemies = {} :: { EnemyBrain.EnemyBrain },
		PendingHits = {} :: { PendingHit },
		Projectiles = {} :: { Projectile },
		Events = {} :: { any },
	}, CombatSession)

	local enemyList = {}
	for id, spawn in map.EnemySpawns do
		self.Enemies[id] = EnemyBrain.new(id, spawn.Enemy, spawn.X, spawn.Y, map)
		enemyList[id] = spawn.Enemy
	end
	self:Emit({ Type = "Start", Hero = heroKey, Enemies = enemyList })
	self:EmitVitals()
	return self
end

export type CombatSession = typeof(CombatSession.new(nil :: any, "", nil :: any))

-------------------------------------------------------------------------------
-- Messages to the client
-------------------------------------------------------------------------------
function CombatSession.Emit(self: CombatSession, event: any)
	table.insert(self.Events, event)
end

function CombatSession.EmitVitals(self: CombatSession)
	self:Emit({ Type = "Vitals", HP = self.HP, MaxHP = self.Hero.HP, Energy = self.Energy })
end

function CombatSession.TakeEvents(self: CombatSession): { any }
	local events = self.Events
	self.Events = {}
	return events
end

-- Small lists instead of named fields keep the message light: x, y, facing, state, HP
function CombatSession.GetSnapshot(self: CombatSession): { any }
	local snapshot = {}
	for id, enemy in self.Enemies do
		snapshot[id] = { math.round(enemy.X), math.round(enemy.Y), enemy.Facing, enemy.State, enemy.HP }
	end
	return snapshot
end

-------------------------------------------------------------------------------
-- Requests from the client
-------------------------------------------------------------------------------
function CombatSession.Move(self: CombatSession, order: number, x: number, y: number, facing: number)
	if order <= self.LastOrder or not self.Alive then
		return
	end
	self.LastOrder = order
	self.Facing = facing
	if self.Guard:TryMove(x, y) then
		return
	end
	-- Impossible move: send the player back to the last safe place
	if self.Time - self.LastCorrection >= CombatConfig.Guard.CorrectionInterval then
		self.LastCorrection = self.Time
		self.Guard:GoToSafePlace()
		self:Emit({ Type = "Correct", X = self.Guard.X, Y = self.Guard.Y })
	end
end

-- Starts the cooldown and returns true if the slot is ready.
local function useCooldown(self: CombatSession, slot: string, cooldown: number): boolean
	local readyAt = self.ReadyAt[slot] or 0
	if self.Time < readyAt - CombatConfig.CooldownTolerance then
		return false
	end
	self.ReadyAt[slot] = math.max(self.Time, readyAt) + cooldown
	return true
end

local function nextMultiplier(self: CombatSession, slot: string, skill: SkillConfig.Skill): number
	if #skill.Multipliers == 1 then
		return skill.Multipliers[1]
	end
	if self.Time - self.LastAttackTime > CombatConfig.ComboResetTime then
		self.ComboIndex = 0
	end
	self.LastAttackTime = self.Time
	self.ComboIndex = self.ComboIndex % #skill.Multipliers + 1
	return skill.Multipliers[self.ComboIndex]
end

function CombatSession.Action(self: CombatSession, slot: string, castId: number)
	if not self.Alive then
		return
	end
	if slot == "Dash" then
		if useCooldown(self, "Dash", MovementConfig.DashCooldown) then
			self.InvulnerableUntil = math.max(self.InvulnerableUntil, self.Time + CombatConfig.DashInvulnerableTime)
			self.Guard:Allow(MovementConfig.DashSpeed * MovementConfig.DashTime)
		end
		return
	end

	local skill = SkillConfig[self.Hero.Skills[slot]]
	if self.Energy < skill.EnergyCost or not useCooldown(self, slot, skill.Cooldown) then
		local remaining = math.max(0, (self.ReadyAt[slot] or 0) - self.Time)
		self:Emit({ Type = "Rejected", Slot = slot, Remaining = remaining, CastId = castId })
		return
	end
	if skill.EnergyCost > 0 then
		self.Energy -= skill.EnergyCost
		self:EmitVitals()
	end

	local multiplier = nextMultiplier(self, slot, skill)
	if skill.Kind == "Projectile" then
		local x, y = CombatMath.GetHitbox(skill, self.Guard.X, self.Guard.Y, self.Guard.W, self.Guard.H, self.Facing)
		table.insert(self.Projectiles, {
			Id = castId, Skill = skill, Multiplier = multiplier,
			X = x, Y = y, Facing = self.Facing, Travelled = 0,
		})
	else
		for hit = 1, skill.Hits do
			table.insert(self.PendingHits, {
				Time = self.Time + skill.Windup + (hit - 1) * skill.HitInterval,
				Skill = skill, Multiplier = multiplier, Facing = self.Facing,
			})
		end
	end
end

-------------------------------------------------------------------------------
-- Damage
-------------------------------------------------------------------------------
local function damageEnemy(
	self: CombatSession, enemy: EnemyBrain.EnemyBrain, skill: SkillConfig.Skill, multiplier: number, pushDirection: number
)
	local hero = self.Hero
	local critical = self.Random:NextNumber() < hero.CritChance
	if critical then
		multiplier *= hero.CritMultiplier
	end
	local damage = CombatMath.GetDamage(hero.ATK, multiplier, enemy.Stats.DEF, self.Random:NextNumber(-1, 1))
	local died = enemy:TakeDamage(damage, pushDirection * skill.Knockback)
	self.Energy = math.min(CombatConfig.MaxEnergy, self.Energy + skill.EnergyGain)
	self:Emit({ Type = "EnemyHit", Id = enemy.Id, Damage = damage, Critical = critical, HP = enemy.HP, Died = died })
end

-- Hits every living enemy inside the box. Returns how many were hit.
local function hitEnemies(
	self: CombatSession, skill: SkillConfig.Skill, multiplier: number, facing: number,
	x: number, y: number, w: number, h: number, maxTargets: number
): number
	local count = 0
	for _, enemy in self.Enemies do
		if count < maxTargets and enemy.State ~= "Dead"
			and Collision.Overlaps(x, y, w, h, enemy.X, enemy.Y, enemy.W, enemy.H)
		then
			count += 1
			local direction = facing
			if skill.Kind == "Area" then
				direction = if enemy.X + enemy.W / 2 >= x + w / 2 then 1 else -1
			end
			damageEnemy(self, enemy, skill, multiplier, direction)
		end
	end
	if count > 0 then
		self:EmitVitals()
	end
	return count
end

local function damagePlayer(self: CombatSession, enemy: EnemyBrain.EnemyBrain)
	local damage = CombatMath.GetDamage(enemy.Stats.ATK, 1, self.Hero.DEF, self.Random:NextNumber(-1, 1))
	self.HP = math.max(0, self.HP - damage)
	self.Energy = math.min(CombatConfig.MaxEnergy, self.Energy + CombatConfig.EnergyWhenHurt)
	self.InvulnerableUntil = self.Time + CombatConfig.HurtInvulnerableTime
	self.Guard:Allow(enemy.Stats.Knockback / 2)
	self:Emit({ Type = "PlayerHit", Damage = damage, PushX = enemy.Facing * enemy.Stats.Knockback })
	self:EmitVitals()

	if self.HP == 0 then
		self.Alive = false
		self.RespawnAt = self.Time + CombatConfig.RespawnTime
		table.clear(self.PendingHits)
		self:Emit({ Type = "PlayerDied", RespawnTime = CombatConfig.RespawnTime })
	end
end

-------------------------------------------------------------------------------
-- One simulation step
-------------------------------------------------------------------------------
local function stepPendingHits(self: CombatSession)
	for index = #self.PendingHits, 1, -1 do
		local hit = self.PendingHits[index]
		if self.Time >= hit.Time then
			table.remove(self.PendingHits, index)
			local guard = self.Guard
			local x, y, w, h = CombatMath.GetHitbox(hit.Skill, guard.X, guard.Y, guard.W, guard.H, hit.Facing)
			hitEnemies(self, hit.Skill, hit.Multiplier, hit.Facing, x, y, w, h, math.huge)
		end
	end
end

local function stepProjectiles(self: CombatSession, dt: number)
	for index = #self.Projectiles, 1, -1 do
		local shot = self.Projectiles[index]
		local skill = shot.Skill
		local distance = (skill.Speed or 0) * dt
		-- Test the whole path of this step, so fast shots never skip an enemy
		local pathX = if shot.Facing > 0 then shot.X else shot.X - distance
		local pathW = skill.Width + distance
		local finished = hitEnemies(self, skill, shot.Multiplier, shot.Facing, pathX, shot.Y, pathW, skill.Height, 1) > 0
		shot.X += shot.Facing * distance
		shot.Travelled += distance
		for _, solid in self.Map.Solids do
			if solid.Kind == "Solid"
				and Collision.Overlaps(shot.X, shot.Y, skill.Width, skill.Height, solid.X, solid.Y, solid.W, solid.H)
			then
				finished = true
			end
		end
		if finished or shot.Travelled >= (skill.Range or 0) then
			table.remove(self.Projectiles, index)
			self:Emit({ Type = "ProjectileEnd", CastId = shot.Id })
		end
	end
end

local function stepEnemies(self: CombatSession, dt: number)
	local guard = self.Guard
	for _, enemy in self.Enemies do
		if enemy.State == "Dead" and enemy.StateTime >= enemy.Stats.RespawnTime then
			enemy:Respawn()
		end
		local target = { X = guard.X, Y = guard.Y, W = guard.W, H = guard.H, Alive = self.Alive }
		if enemy:Step(dt, target) and self.Alive and self.Time >= self.InvulnerableUntil then
			local x, y, w, h = enemy:GetStrikeBox()
			if Collision.Overlaps(x, y, w, h, guard.X, guard.Y, guard.W, guard.H) then
				damagePlayer(self, enemy)
			end
		end
	end
end

function CombatSession.Step(self: CombatSession, dt: number)
	self.Time += dt
	self.Guard:Step(dt)
	stepPendingHits(self)
	stepProjectiles(self, dt)
	stepEnemies(self, dt)

	if not self.Alive and self.Time >= self.RespawnAt then
		local point = PlayerBody.FindCheckpoint(self.Map, self.Guard.X)
		self.Alive = true
		self.HP = self.Hero.HP
		self.InvulnerableUntil = self.Time + 1
		self.LastCorrection = self.Time -- old packets may still arrive; ignore them quietly
		self.Guard:Reset(point.X - self.Guard.W / 2, point.Y - self.Guard.H)
		self:Emit({ Type = "PlayerRespawned", X = self.Guard.X, Y = self.Guard.Y })
		self:EmitVitals()
	end
end

return CombatSession
