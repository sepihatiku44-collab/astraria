--!strict
-- PlayerView: draws the player. Placeholder = a blue box with a small "eye"
-- that shows which way the hero is facing. The dash leaves a short trail.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local AssetConfig = require(Astraria.Config.AssetConfig)
local Sprite = require(script.Parent.Sprite)

local TRAIL_COUNT = 5
local TRAIL_INTERVAL = 0.03
local TRAIL_LIFE = 0.22
local HERO_COLOR = Color3.fromRGB(96, 170, 255)
local HURT_COLOR = Color3.fromRGB(255, 80, 80)

local PlayerView = {}
PlayerView.__index = PlayerView

function PlayerView.new(parent: Frame, width: number, height: number, mapWidth: number, mapHeight: number)
	-- The trail is created once and reused, which is cheaper than creating new labels
	local trail = {}
	for _ = 1, TRAIL_COUNT do
		local label = Sprite.new({ X = 0, Y = 0, W = width, H = height, Color = HERO_COLOR }, parent, 1)
		label.Name = "DashTrail"
		label.Visible = false
		table.insert(trail, { Label = label, Life = 0 })
	end

	local body = Sprite.new({ X = 0, Y = 0, W = width, H = height, Color = HERO_COLOR, Asset = "Hero" }, parent, 2)
	local eye = Sprite.new({ X = 0, Y = 14, W = 8, H = 10, Color = Color3.fromRGB(16, 20, 48) }, body, 1)
	eye.Visible = AssetConfig.Hero == ""

	return setmetatable({
		Body = body,
		Eye = eye,
		Trail = trail,
		NextTrail = 1,
		TrailTimer = 0,
		Width = width,
		MapWidth = mapWidth,
		MapHeight = mapHeight,
		FlashTimer = 0,
	}, PlayerView)
end

export type PlayerView = typeof(PlayerView.new(nil :: any, 0, 0, 0, 0))

-- Turns red for a moment after taking damage.
function PlayerView.Flash(self: PlayerView)
	self.FlashTimer = 0.12
end

function PlayerView.SetDead(self: PlayerView, dead: boolean)
	local transparency = if dead then 0.7 else 0
	if AssetConfig.Hero == "" then
		self.Body.BackgroundTransparency = transparency
	else
		self.Body.ImageTransparency = transparency
	end
end

function PlayerView.Update(self: PlayerView, dt: number, x: number, y: number, facing: number, state: string)
	local position = UDim2.fromScale(x / self.MapWidth, y / self.MapHeight)
	self.Body.Position = position
	self.Eye.Position = UDim2.fromOffset(if facing > 0 then self.Width - 14 else 6, 14)

	self.FlashTimer = math.max(0, self.FlashTimer - dt)
	local flashing = self.FlashTimer > 0
	self.Body.BackgroundColor3 = if flashing then HURT_COLOR else HERO_COLOR
	self.Body.ImageColor3 = if flashing then HURT_COLOR else Color3.new(1, 1, 1)

	self.TrailTimer -= dt
	if state == "Dash" and self.TrailTimer <= 0 then
		self.TrailTimer = TRAIL_INTERVAL
		local ghost = self.Trail[self.NextTrail]
		self.NextTrail = self.NextTrail % TRAIL_COUNT + 1
		ghost.Life = TRAIL_LIFE
		ghost.Label.Position = position
	end
	for _, ghost in self.Trail do
		ghost.Life = math.max(0, ghost.Life - dt)
		ghost.Label.Visible = ghost.Life > 0
		ghost.Label.BackgroundTransparency = 1 - 0.5 * ghost.Life / TRAIL_LIFE
	end
end

return PlayerView
