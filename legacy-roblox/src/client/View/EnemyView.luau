--!strict
-- EnemyView: draws one enemy with HP bar, hit flash and attack warning.
-- Positions come from the server about 15 times per second and are smoothed here.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
local EnemyConfig = require(Astraria.Config.EnemyConfig)
local Animator = require(script.Parent.Animator)
local Sprite = require(script.Parent.Sprite)

local FOLLOW_SPEED = 16
local SNAP_DISTANCE = 200
local FLASH_TIME = 0.1
local WARNING_COLOR = Color3.fromRGB(255, 70, 70)
local WHITE = Color3.new(1, 1, 1)

-- enemy state on the server -> animation clip
local CLIPS = {
	Patrol = "Walk", Chase = "Walk", Windup = "Windup", Strike = "Strike",
	Recover = "Recover", Stagger = "Hurt", Dead = "Dead",
}

local EnemyView = {}
EnemyView.__index = EnemyView

function EnemyView.new(parent: Frame, enemyKey: string, mapWidth: number, mapHeight: number)
	local stats = EnemyConfig[enemyKey]
	local body = Sprite.new({
		X = 0, Y = 0, W = stats.Width, H = stats.Height, Color = stats.Color,
	}, parent, 5)
	body.Name = enemyKey
	body.Visible = false

	-- With a picture, the body box is invisible and only holds the picture, bar and warning
	local animator = Animator.new(stats.Sprite, body, 1)
	local usesPlaceholder = animator == nil
	if animator then
		body.BackgroundTransparency = 1
		local sprite = ArtConfig.Sprites[stats.Sprite]
		animator.Label.Position = UDim2.fromOffset(
			(stats.Width - sprite.W * ArtConfig.Scale) / 2,
			stats.Height - (sprite.H - 1) * ArtConfig.Scale
		)
	end
	local eye = Sprite.new({ X = 0, Y = 12, W = 9, H = 9, Color = Color3.fromRGB(255, 90, 90) }, body, 1)
	eye.Visible = usesPlaceholder

	-- Red area = where the attack is about to hit
	local warning = Sprite.new({
		X = 0, Y = -10, W = stats.StrikeWidth, H = stats.Height + 10, Color = WARNING_COLOR, Transparency = 0.65,
	}, body, 0)
	warning.Name = "Warning"
	warning.Visible = false

	local mark = Instance.new("TextLabel")
	mark.Name = "WarningMark"
	mark.AnchorPoint = Vector2.new(0.5, 1)
	mark.BackgroundTransparency = 1
	mark.Position = UDim2.new(0.5, 0, 0, -16)
	mark.Size = UDim2.fromOffset(40, 34)
	mark.Font = Enum.Font.Arcade
	mark.Text = "!"
	mark.TextColor3 = WARNING_COLOR
	mark.TextSize = 34
	mark.Visible = false
	mark.Parent = body

	local barBack = Sprite.new({ X = -8, Y = -14, W = stats.Width + 16, H = 7, Color = Color3.fromRGB(16, 20, 48) }, body, 2)
	local bar = Sprite.new({ X = 0, Y = 0, W = 0, H = 0, Color = Color3.fromRGB(236, 80, 92) }, barBack, 1)
	bar.Name = "HP"

	return setmetatable({
		Stats = stats,
		MapWidth = mapWidth, MapHeight = mapHeight,
		Animator = animator,
		BarBack = barBack,
		Body = body, Eye = eye, Warning = warning, Mark = mark, Bar = bar,
		X = 0, Y = 0, TargetX = 0, TargetY = 0,
		Facing = 1,
		State = "Dead",
		Seen = false, -- true after the first position arrives
		HP = stats.HP,
		FlashTimer = 0,
	}, EnemyView)
end

export type EnemyView = typeof(EnemyView.new(nil :: any, "", 0, 0))

-- data = { x, y, facing, state, HP }, see CombatSession.GetSnapshot
function EnemyView.SetData(self: EnemyView, data: { any })
	local wasDead = self.State == "Dead"
	self.Seen = true
	self.TargetX, self.TargetY, self.Facing, self.State, self.HP = data[1], data[2], data[3], data[4], data[5]
	if wasDead or math.abs(self.TargetX - self.X) > SNAP_DISTANCE then
		self.X, self.Y = self.TargetX, self.TargetY
	end
end

function EnemyView.Hit(self: EnemyView, hp: number)
	self.HP = hp
	self.FlashTimer = FLASH_TIME
end

function EnemyView.Update(self: EnemyView, dt: number)
	local blend = 1 - math.exp(-FOLLOW_SPEED * dt)
	self.X += (self.TargetX - self.X) * blend
	self.Y += (self.TargetY - self.Y) * blend
	self.FlashTimer = math.max(0, self.FlashTimer - dt)

	local stats = self.Stats
	local dead = self.State == "Dead"
	local animator = self.Animator
	if animator then
		animator:SetFacing(self.Facing)
		animator:Play(CLIPS[self.State])
		animator:Update(dt)
		animator.Label.ImageTransparency = if self.FlashTimer > 0 then 0.45 else 0
	else
		self.Body.BackgroundColor3 = if self.FlashTimer > 0 then WHITE else stats.Color
	end
	-- Keep a dead enemy on screen until its death animation ends
	self.Body.Visible = self.Seen and (not dead or (animator ~= nil and not animator:IsFinished()))
	self.BarBack.Visible = not dead
	self.Body.Position = UDim2.fromScale(self.X / self.MapWidth, self.Y / self.MapHeight)
	self.Bar.Size = UDim2.fromScale(math.clamp(self.HP / stats.HP, 0, 1), 1)
	self.Eye.Position = UDim2.fromOffset(if self.Facing > 0 then stats.Width - 14 else 5, 12)

	local warning = self.State == "Windup" or self.State == "Strike"
	self.Mark.Visible = warning
	self.Warning.Visible = warning
	self.Warning.Position = UDim2.fromOffset(if self.Facing > 0 then stats.Width else -stats.StrikeWidth, -10)
	self.Warning.BackgroundTransparency = if self.State == "Strike" then 0.5 else 0.75
end

return EnemyView
