--!strict
-- CombatController: sends attack requests to the server and shows the results.
-- Effects start at once so the game feels fast, but damage always comes from the server.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local CombatConfig = require(Astraria.Config.CombatConfig)
local GameConfig = require(Astraria.Config.GameConfig)
local HeroConfig = require(Astraria.Config.HeroConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local SkillConfig = require(Astraria.Config.SkillConfig)
local CombatMath = require(Astraria.Shared.CombatMath)
local InputController = require(script.Parent.InputController)
local View = script.Parent.Parent.View
local CombatHud = require(View.CombatHud)
local EffectsView = require(View.EffectsView)
local EnemyView = require(View.EnemyView)
local Sprite = require(View.Sprite)

local SKILL_SLOTS = { "Skill1", "Skill2", "Skill3", "Ultimate" }
local EFFECT_LIFE = 0.18
local ACTION_TIME = 0.32 -- how long an attack animation shows
local WHITE = Color3.new(1, 1, 1)
local CRITICAL_COLOR = Color3.fromRGB(255, 196, 70)
local HURT_COLOR = Color3.fromRGB(255, 96, 96)

local CombatController = {}
CombatController.__index = CombatController

function CombatController.new(map: any, body: any, playerView: any, camera: any, actors: Frame, playerGui: PlayerGui)
	local remotes = Astraria:WaitForChild("Remotes")
	local hero = HeroConfig[GameConfig.StartHero]
	body.RunSpeed = MovementConfig.RunSpeed * hero.SPD / 100

	local self = setmetatable({
		Map = map, Body = body, PlayerView = playerView, Camera = camera, Actors = actors,
		Hero = hero,
		Effects = EffectsView.new(actors, map.Width, map.Height),
		Hud = CombatHud.new(playerGui, InputController.Tap),
		Enemies = {} :: { [number]: EnemyView.EnemyView },
		PlayerMove = remotes:WaitForChild("PlayerMove") :: any,
		PlayerAction = remotes:WaitForChild("PlayerAction") :: any,

		Started = false,
		Alive = true,
		Clock = 0,
		HP = hero.HP, MaxHP = hero.HP, Energy = 0,
		ReadyAt = {} :: { [string]: number },
		Order = 0, -- number of the last message sent
		MoveTimer = 0,
		LastDashCount = body.DashCount,
		LastSnapshot = 0,
		ClipIndex = 0,
		HasArt = Sprite.GetSheet("Characters") ~= nil,
	}, CombatController)

	local combatEvents = remotes:WaitForChild("CombatEvents") :: any
	local enemySnapshot = remotes:WaitForChild("EnemySnapshot") :: any
	local clientReady = remotes:WaitForChild("ClientReady") :: any

	combatEvents.OnClientEvent:Connect(function(events: { any })
		for _, event in events do
			self:HandleEvent(event)
		end
	end)
	enemySnapshot.OnClientEvent:Connect(function(order: number, snapshot: { any })
		if order <= self.LastSnapshot then
			return -- an old packet arrived late
		end
		self.LastSnapshot = order
		for id, data in snapshot do
			local enemy = self.Enemies[id]
			if enemy then
				enemy:SetData(data)
			end
		end
	end)
	self.Hud:SetVitals(self.HP, self.MaxHP, self.Energy, CombatConfig.MaxEnergy)
	clientReady:FireServer()
	return self
end

export type CombatController = typeof(CombatController.new(
	nil :: any, nil :: any, nil :: any, nil :: any, nil :: any, nil :: any
))

-------------------------------------------------------------------------------
-- Messages from the server
-------------------------------------------------------------------------------
local handlers: { [string]: (self: CombatController, event: any) -> () } = {}

function handlers.Start(self, event)
	for id, enemyKey in event.Enemies do
		self.Enemies[id] = EnemyView.new(self.Actors, enemyKey, self.Map.Width, self.Map.Height)
	end
	self.Started = true
end

function handlers.Vitals(self, event)
	self.HP, self.MaxHP, self.Energy = event.HP, event.MaxHP, event.Energy
	self.Hud:SetVitals(self.HP, self.MaxHP, self.Energy, CombatConfig.MaxEnergy)
end

function handlers.EnemyHit(self, event)
	local enemy = self.Enemies[event.Id]
	if enemy then
		enemy:Hit(event.HP)
		local text = if event.Critical then `{event.Damage}!` else tostring(event.Damage)
		self.Effects:ShowNumber(
			enemy.X + enemy.Stats.Width / 2, enemy.Y - 14, text,
			if event.Critical then CRITICAL_COLOR else WHITE,
			if event.Critical then 34 else 24
		)
	end
end

function handlers.PlayerHit(self, event)
	self.PlayerView:Flash()
	self.Effects:ShowNumber(self.Body.X + self.Body.W / 2, self.Body.Y, `-{event.Damage}`, HURT_COLOR, 28)
	self.Body:Knockback(event.PushX, -CombatConfig.KnockbackUp)
end

function handlers.PlayerDied(self, event)
	self.Alive = false
	self.PlayerView:SetDead(true)
	self.Hud:ShowMessage("DEFEATED")
end

function handlers.PlayerRespawned(self, event)
	self.Alive = true
	self.PlayerView:SetDead(false)
	self.Hud:ShowMessage(nil)
	self:PlaceBody(event.X, event.Y)
end

-- The server did not accept our position
function handlers.Correct(self, event)
	self:PlaceBody(event.X, event.Y)
end

-- The server refused a skill: show the real cooldown
function handlers.Rejected(self, event)
	self.ReadyAt[event.Slot] = self.Clock + event.Remaining
	self.Effects:RemoveProjectile(event.CastId)
end

function handlers.ProjectileEnd(self, event)
	self.Effects:RemoveProjectile(event.CastId)
end

function CombatController.HandleEvent(self: CombatController, event: any)
	local handler = handlers[event.Type]
	if handler then
		handler(self, event)
	end
end

function CombatController.PlaceBody(self: CombatController, x: number, y: number)
	self.Body:PlaceAt({ X = x + self.Body.W / 2, Y = y + self.Body.H })
	self.Camera:Snap()
end

-------------------------------------------------------------------------------
-- Messages to the server
-------------------------------------------------------------------------------
function CombatController.SendAction(self: CombatController, action: string): number
	self.Order += 1
	self.PlayerAction:FireServer(self.Order, self.Body.X, self.Body.Y, self.Body.Facing, action)
	return self.Order
end

local function showSkill(self: CombatController, skill: SkillConfig.Skill, castId: number)
	local body = self.Body
	self.ClipIndex = self.ClipIndex % #skill.Clips + 1
	self.PlayerView:PlayAction(skill.Clips[self.ClipIndex], math.max(ACTION_TIME, skill.Windup + 0.2))

	local x, y, w, h = CombatMath.GetHitbox(skill, body.X, body.Y, body.W, body.H, body.Facing)
	if skill.Kind == "Projectile" then
		self.Effects:AddProjectile(castId, x, y, w, h, body.Facing * (skill.Speed or 0), skill.Range or 0, skill.Color, skill.Effect)
		return
	end
	for hit = 1, skill.Hits do
		local delay = skill.Windup + (hit - 1) * skill.HitInterval
		if not self.HasArt then
			self.Effects:ShowBox(x, y, w, h, skill.Color, EFFECT_LIFE, delay)
		elseif skill.Effect and (hit == 1 or not skill.EffectOnce) then
			self.Effects:ShowPicture(skill.Effect, x, y + (skill.EffectY or 0), body.Facing, delay)
		end
	end
end

function CombatController.UseSkill(self: CombatController, slot: string)
	local skill = SkillConfig[self.Hero.Skills[slot]]
	if self.Clock < (self.ReadyAt[slot] or 0) or self.Energy < skill.EnergyCost then
		return
	end
	self.ReadyAt[slot] = self.Clock + skill.Cooldown
	self.Energy -= skill.EnergyCost
	showSkill(self, skill, self:SendAction(slot))
end

-- Call once per frame, after the physics steps.
function CombatController.Update(self: CombatController, dt: number)
	self.Clock += dt
	self.Effects:Update(dt)
	for _, enemy in self.Enemies do
		enemy:Update(dt)
	end

	local canAct = self.Started and self.Alive
	-- Always read the presses, so old presses do not fire later
	local attack = InputController.TakePress("Attack") or InputController.IsHeld("Attack")
	if attack and canAct then
		self:UseSkill("Attack")
	end
	for _, slot in SKILL_SLOTS do
		if InputController.TakePress(slot) and canAct then
			self:UseSkill(slot)
		end
		local skill = SkillConfig[self.Hero.Skills[slot]]
		local remaining = math.max(0, (self.ReadyAt[slot] or 0) - self.Clock)
		self.Hud:SetSkill(slot, remaining, skill.Cooldown, self.Energy >= skill.EnergyCost)
	end

	if self.Body.DashCount ~= self.LastDashCount then
		self.LastDashCount = self.Body.DashCount
		if canAct then
			self:SendAction("Dash")
		end
	end

	self.MoveTimer += dt
	if canAct and self.MoveTimer >= 1 / CombatConfig.MoveSendRate then
		self.MoveTimer = 0
		self.Order += 1
		self.PlayerMove:FireServer(self.Order, self.Body.X, self.Body.Y, self.Body.Facing)
	end
end

return CombatController
