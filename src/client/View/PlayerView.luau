--!strict
-- PlayerView: draws the hero. Uses the animated sprite when it is uploaded,
-- otherwise a blue box with a small "eye". The dash leaves a short trail.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
local Animator = require(script.Parent.Animator)
local Sprite = require(script.Parent.Sprite)

local TRAIL_COUNT = 5
local TRAIL_INTERVAL = 0.03
local TRAIL_LIFE = 0.22
local FLASH_TIME = 0.12
local HURT_TIME = 0.25
local HERO_COLOR = Color3.fromRGB(96, 170, 255)
local HURT_COLOR = Color3.fromRGB(255, 80, 80)
local WHITE = Color3.new(1, 1, 1)

local PlayerView = {}
PlayerView.__index = PlayerView

function PlayerView.new(
	parent: Frame, spriteKey: string, width: number, height: number, mapWidth: number, mapHeight: number
)
	local animator = Animator.new(spriteKey, parent, 11)
	local artSize = if animator then animator.Label.Size else UDim2.fromOffset(width, height)

	-- The trail is created once and reused, which is cheaper than creating new labels
	local trail = {}
	for _ = 1, TRAIL_COUNT do
		local label
		if animator then
			label = Sprite.NewImage(animator.Label.Image, parent, 10)
			label.Size = artSize
			label.ImageColor3 = HERO_COLOR
		else
			label = Sprite.new({ X = 0, Y = 0, W = width, H = height, Color = HERO_COLOR }, parent, 10)
		end
		label.Name = "DashTrail"
		label.Visible = false
		table.insert(trail, { Label = label, Life = 0 })
	end

	local box, eye = nil, nil
	if not animator then
		box = Sprite.new({ X = 0, Y = 0, W = width, H = height, Color = HERO_COLOR }, parent, 11)
		box.Name = "Hero"
		eye = Sprite.new({ X = 0, Y = 14, W = 8, H = 10, Color = Color3.fromRGB(16, 20, 48) }, box, 1)
	end

	-- The picture is bigger than the hitbox: line up the feet and the middle
	local sprite = ArtConfig.Sprites[spriteKey]
	return setmetatable({
		Animator = animator,
		Box = box :: ImageLabel?,
		Eye = eye :: ImageLabel?,
		OffsetX = if animator then (width - sprite.W * ArtConfig.Scale) / 2 else 0,
		OffsetY = if animator then height - (sprite.H - 1) * ArtConfig.Scale else 0,
		Trail = trail,
		NextTrail = 1,
		TrailTimer = 0,
		FlashTimer = 0,
		ActionClip = nil :: string?, -- attack or hurt clip that plays over running
		ActionTimer = 0,
		Dead = false,
		Width = width,
		MapWidth = mapWidth,
		MapHeight = mapHeight,
	}, PlayerView)
end

export type PlayerView = typeof(PlayerView.new(nil :: any, "", 0, 0, 0, 0))

-- Plays a clip once, for example an attack.
function PlayerView.PlayAction(self: PlayerView, clipName: string, seconds: number)
	self.ActionClip = clipName
	self.ActionTimer = seconds
	if self.Animator then
		self.Animator:Play(clipName, true)
	end
end

-- Turns red for a moment after taking damage.
function PlayerView.Flash(self: PlayerView)
	self.FlashTimer = FLASH_TIME
	self:PlayAction("Hurt", HURT_TIME)
end

function PlayerView.SetDead(self: PlayerView, dead: boolean)
	self.Dead = dead
	self.ActionTimer = 0
	if self.Box then
		self.Box.BackgroundTransparency = if dead then 0.7 else 0
	end
end

local function updateAnimation(self: PlayerView, animator: Animator.Animator, dt: number, facing: number, state: string)
	animator:SetFacing(facing)
	if self.Dead then
		animator:Play("Dead")
	elseif state == "Dash" then
		self.ActionTimer = 0
		animator:Play("Dash")
	elseif self.ActionTimer > 0 and self.ActionClip then
		animator:Play(self.ActionClip)
	else
		animator:Play(state)
	end
	animator:Update(dt)
end

local function updateTrail(self: PlayerView, dt: number, position: UDim2, state: string)
	self.TrailTimer -= dt
	if state == "Dash" and self.TrailTimer <= 0 then
		self.TrailTimer = TRAIL_INTERVAL
		local ghost = self.Trail[self.NextTrail]
		self.NextTrail = self.NextTrail % TRAIL_COUNT + 1
		ghost.Life = TRAIL_LIFE
		ghost.Label.Position = position
		if self.Animator then
			ghost.Label.ImageRectOffset = self.Animator.Label.ImageRectOffset
			ghost.Label.ImageRectSize = self.Animator.Label.ImageRectSize
		end
	end
	for _, ghost in self.Trail do
		ghost.Life = math.max(0, ghost.Life - dt)
		ghost.Label.Visible = ghost.Life > 0
		local transparency = 1 - 0.5 * ghost.Life / TRAIL_LIFE
		if self.Animator then
			ghost.Label.ImageTransparency = transparency
		else
			ghost.Label.BackgroundTransparency = transparency
		end
	end
end

function PlayerView.Update(self: PlayerView, dt: number, x: number, y: number, facing: number, state: string)
	self.FlashTimer = math.max(0, self.FlashTimer - dt)
	self.ActionTimer = math.max(0, self.ActionTimer - dt)
	local flashing = self.FlashTimer > 0
	local position = UDim2.fromScale((x + self.OffsetX) / self.MapWidth, (y + self.OffsetY) / self.MapHeight)

	if self.Animator then
		self.Animator.Label.Position = position
		self.Animator.Label.ImageColor3 = if flashing then HURT_COLOR else WHITE
		updateAnimation(self, self.Animator, dt, facing, state)
	elseif self.Box and self.Eye then
		self.Box.Position = position
		self.Box.BackgroundColor3 = if flashing then HURT_COLOR else HERO_COLOR
		self.Eye.Position = UDim2.fromOffset(if facing > 0 then self.Width - 14 else 6, 14)
	end
	updateTrail(self, dt, position, state)
end

return PlayerView
