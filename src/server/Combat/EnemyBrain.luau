--!strict
-- EnemyBrain: enemy movement and decisions. Runs only on the server.
--
--   Patrol  -> sees the player -> Chase
--   Chase   -> close enough    -> Windup (warning) -> Strike (hit) -> Recover -> Chase
--   Stagger : short stun after a hit      Dead : waits, then comes back

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local EnemyConfig = require(Astraria.Config.EnemyConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local Collision = require(Astraria.Shared.Collision)

local PATROL_PAUSE_DISTANCE = 4
local LEDGE_PROBE = 6
local PUSH_FRICTION = 1400

-- Which states may follow each state. Anything else is a bug and stops with an error.
local TRANSITIONS: { [string]: { [string]: boolean } } = {
	Patrol = { Chase = true, Stagger = true, Dead = true },
	Chase = { Patrol = true, Windup = true, Stagger = true, Dead = true },
	Windup = { Strike = true, Stagger = true, Dead = true },
	Strike = { Recover = true, Dead = true },
	Recover = { Chase = true, Stagger = true, Dead = true },
	Stagger = { Chase = true, Dead = true },
	Dead = { Patrol = true },
}

export type Target = { X: number, Y: number, W: number, H: number, Alive: boolean }

local EnemyBrain = {}
EnemyBrain.__index = EnemyBrain

function EnemyBrain.new(id: number, enemyKey: string, spawnX: number, spawnY: number, map: any)
	local stats = EnemyConfig[enemyKey]
	return setmetatable({
		Id = id,
		Key = enemyKey,
		Stats = stats,
		Map = map,
		SpawnX = spawnX - stats.Width / 2,
		SpawnY = spawnY - stats.Height,
		X = spawnX - stats.Width / 2,
		Y = spawnY - stats.Height,
		W = stats.Width,
		H = stats.Height,
		HP = stats.HP,
		Facing = -1,
		VelocityY = 0,
		PushX = 0, -- knockback speed
		State = "Patrol",
		StateTime = 0,
		StaggerCooldown = 0,
	}, EnemyBrain)
end

export type EnemyBrain = typeof(EnemyBrain.new(0, "", 0, 0, nil :: any))

function EnemyBrain.SetState(self: EnemyBrain, state: string)
	assert(TRANSITIONS[self.State][state], `Enemy cannot go from {self.State} to {state}`)
	self.State = state
	self.StateTime = 0
end

-- The area hit by Strike.
function EnemyBrain.GetStrikeBox(self: EnemyBrain): (number, number, number, number)
	local width = self.Stats.StrikeWidth
	local x = if self.Facing > 0 then self.X + self.W else self.X - width
	return x, self.Y - 10, width, self.H + 10
end

-- Returns true if this damage killed the enemy.
function EnemyBrain.TakeDamage(self: EnemyBrain, damage: number, pushX: number): boolean
	if self.State == "Dead" then
		return false
	end
	self.HP = math.max(0, self.HP - damage)
	if self.HP == 0 then
		self:SetState("Dead")
		return true
	end
	self.PushX = pushX
	if self.StaggerCooldown == 0 and TRANSITIONS[self.State].Stagger then
		self.StaggerCooldown = self.Stats.StaggerCooldown
		self:SetState("Stagger")
	end
	return false
end

local function hasGroundAt(self: EnemyBrain, x: number): boolean
	for _, solid in self.Map.Solids do
		if Collision.Overlaps(x, self.Y + self.H, 1, LEDGE_PROBE, solid.X, solid.Y, solid.W, solid.H) then
			return true
		end
	end
	return false
end

-- Moves sideways but never walks off a ledge. Returns false if it could not move.
local function walk(self: EnemyBrain, deltaX: number): boolean
	if deltaX == 0 then
		return true
	end
	local frontEdge = if deltaX > 0 then self.X + self.W + deltaX else self.X + deltaX
	if not hasGroundAt(self, frontEdge) then
		return false
	end
	local newX, hitWall = Collision.MoveX(self.X, self.Y, self.W, self.H, deltaX, self.Map.Solids)
	self.X = math.clamp(newX, 0, self.Map.Width - self.W)
	return not hitWall
end

local function seesTarget(self: EnemyBrain, target: Target): boolean
	local distanceX = math.abs((target.X + target.W / 2) - (self.X + self.W / 2))
	local distanceY = math.abs((target.Y + target.H) - (self.Y + self.H))
	return target.Alive and distanceX < self.Stats.AggroRange and distanceY < self.Stats.AggroHeight
end

local function patrol(self: EnemyBrain, dt: number, target: Target)
	if seesTarget(self, target) then
		self:SetState("Chase")
		return
	end
	local offset = self.X - self.SpawnX
	if math.abs(offset) > self.Stats.PatrolDistance then
		self.Facing = if offset > 0 then -1 else 1
	end
	if not walk(self, self.Facing * self.Stats.PatrolSpeed * dt) then
		self.Facing = -self.Facing
	end
end

local function chase(self: EnemyBrain, dt: number, target: Target)
	if not seesTarget(self, target) then
		self:SetState("Patrol")
		return
	end
	local distance = (target.X + target.W / 2) - (self.X + self.W / 2)
	if math.abs(distance) > PATROL_PAUSE_DISTANCE then
		self.Facing = if distance > 0 then 1 else -1
	end
	local gap = math.abs(distance) - (self.W + target.W) / 2
	if gap > self.Stats.AttackRange then
		walk(self, self.Facing * self.Stats.ChaseSpeed * dt)
	elseif math.abs((target.Y + target.H) - (self.Y + self.H)) < self.H then
		self:SetState("Windup")
	end
end

-- Runs one step. Returns true on the step when the attack hits.
function EnemyBrain.Step(self: EnemyBrain, dt: number, target: Target): boolean
	self.StateTime += dt
	self.StaggerCooldown = math.max(0, self.StaggerCooldown - dt)
	if self.State == "Dead" then
		return false
	end

	-- Knockback and gravity
	walk(self, self.PushX * dt)
	self.PushX = if self.PushX > 0
		then math.max(0, self.PushX - PUSH_FRICTION * dt)
		else math.min(0, self.PushX + PUSH_FRICTION * dt)
	self.VelocityY = math.min(self.VelocityY + MovementConfig.Gravity * dt, MovementConfig.MaxFallSpeed)
	local newY, landed = Collision.MoveY(self.X, self.Y, self.W, self.H, self.VelocityY * dt, self.Map.Solids)
	self.Y = newY
	if landed then
		self.VelocityY = 0
	end

	local stats = self.Stats
	if self.State == "Patrol" then
		patrol(self, dt, target)
	elseif self.State == "Chase" then
		chase(self, dt, target)
	elseif self.State == "Windup" and self.StateTime >= stats.WindupTime then
		self:SetState("Strike")
		return true
	elseif self.State == "Strike" and self.StateTime >= stats.StrikeTime then
		self:SetState("Recover")
	elseif self.State == "Recover" and self.StateTime >= stats.RecoverTime then
		self:SetState("Chase")
	elseif self.State == "Stagger" and self.StateTime >= stats.StaggerTime then
		self:SetState("Chase")
	end
	return false
end

-- Brings a dead enemy back at its spawn point.
function EnemyBrain.Respawn(self: EnemyBrain)
	self.X, self.Y = self.SpawnX, self.SpawnY
	self.HP = self.Stats.HP
	self.VelocityY, self.PushX = 0, 0
	self:SetState("Patrol")
end

return EnemyBrain
