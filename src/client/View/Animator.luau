--!strict
-- Animator: plays frames from a sprite sheet on one ImageLabel.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
local Sprite = require(script.Parent.Sprite)

local Animator = {}
Animator.__index = Animator

local function create(sheetId: string, spriteKey: string, parent: Instance, zIndex: number)
	local sprite = ArtConfig.Sprites[spriteKey]
	local label = Sprite.NewImage(sheetId, parent, zIndex)
	label.Name = spriteKey
	label.Size = UDim2.fromOffset(sprite.W * ArtConfig.Scale, sprite.H * ArtConfig.Scale)
	return setmetatable({
		Label = label,
		Sprite = sprite,
		ClipName = "",
		Time = 0,
		Frame = 0, -- 0 = nothing drawn yet
		Facing = 1,
	}, Animator)
end

export type Animator = typeof(create("", "", nil :: any, 1))

-- Returns nil while the sprite sheet has no image ID, so the caller can use a box.
function Animator.new(spriteKey: string, parent: Instance, zIndex: number): Animator?
	local sheetId = Sprite.GetSheet(ArtConfig.Sprites[spriteKey].Sheet)
	return if sheetId then create(sheetId, spriteKey, parent, zIndex) else nil
end

local function showFrame(self: Animator, frame: number)
	self.Frame = frame
	local spot = self.Sprite.Clips[self.ClipName].Frames[frame]
	local width, height = self.Sprite.W, self.Sprite.H
	-- A negative width mirrors the picture
	if self.Facing > 0 then
		self.Label.ImageRectOffset = Vector2.new(spot[1], spot[2])
		self.Label.ImageRectSize = Vector2.new(width, height)
	else
		self.Label.ImageRectOffset = Vector2.new(spot[1] + width, spot[2])
		self.Label.ImageRectSize = Vector2.new(-width, height)
	end
end

-- Starts a clip. Does nothing if it is already playing, unless restart is true.
function Animator.Play(self: Animator, clipName: string, restart: boolean?)
	if self.ClipName ~= clipName or restart then
		self.ClipName = clipName
		self.Time = 0
		showFrame(self, 1)
	end
end

function Animator.SetFacing(self: Animator, facing: number)
	if facing ~= self.Facing then
		self.Facing = facing
		if self.Frame > 0 then
			showFrame(self, self.Frame)
		end
	end
end

function Animator.Update(self: Animator, dt: number)
	local clip = self.Sprite.Clips[self.ClipName]
	if not clip then
		return
	end
	self.Time += dt
	while self.Time >= clip.Times[self.Frame] do
		if self.Frame < #clip.Frames then
			self.Time -= clip.Times[self.Frame]
			showFrame(self, self.Frame + 1)
		elseif clip.Loop then
			self.Time -= clip.Times[self.Frame]
			showFrame(self, 1)
		else
			return -- stay on the last frame
		end
	end
end

-- True when a clip that does not loop has finished.
function Animator.IsFinished(self: Animator): boolean
	local clip = self.Sprite.Clips[self.ClipName]
	return clip ~= nil and not clip.Loop and self.Frame == #clip.Frames and self.Time >= clip.Times[self.Frame]
end

return Animator
