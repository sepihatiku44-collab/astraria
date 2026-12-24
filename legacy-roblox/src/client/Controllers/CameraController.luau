--!strict
-- CameraController: a smooth 2D camera that follows the player and stays inside the map.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local CameraConfig = require(Astraria.Config.GameConfig).Camera

local CameraController = {}
CameraController.__index = CameraController

function CameraController.new(mapWidth: number, mapHeight: number)
	return setmetatable({
		MapWidth = mapWidth,
		MapHeight = mapHeight,
		CenterX = 0,
		CenterY = 0,
		LookAhead = 0,
		NeedsSnap = true,
		X = 0, -- top left corner of the view
		Y = 0,
	}, CameraController)
end

export type CameraController = typeof(CameraController.new(0, 0))

-- Next update jumps straight to the player (used after a respawn).
function CameraController.Snap(self: CameraController)
	self.NeedsSnap = true
end

function CameraController.Update(
	self: CameraController,
	dt: number, targetX: number, targetY: number, facing: number, viewWidth: number, viewHeight: number
)
	-- 1 - exp(-speed * dt) gives the same smoothness at any FPS
	local function blend(speed: number): number
		return if self.NeedsSnap then 1 else 1 - math.exp(-speed * dt)
	end

	self.LookAhead += (facing * CameraConfig.LookAhead - self.LookAhead) * blend(CameraConfig.LookAheadSpeed)

	-- Keep the target inside the map, so the camera does not lag when leaving an edge
	local halfW, halfH = viewWidth / 2, viewHeight / 2
	local goalX = math.clamp(targetX + self.LookAhead, halfW, math.max(halfW, self.MapWidth - halfW))
	local goalY = math.clamp(targetY + CameraConfig.OffsetY, halfH, math.max(halfH, self.MapHeight - halfH))

	self.CenterX += (goalX - self.CenterX) * blend(CameraConfig.FollowSpeedX)
	self.CenterY += (goalY - self.CenterY) * blend(CameraConfig.FollowSpeedY)
	self.NeedsSnap = false

	self.X = math.clamp(self.CenterX - halfW, 0, math.max(0, self.MapWidth - viewWidth))
	self.Y = math.clamp(self.CenterY - halfH, 0, math.max(0, self.MapHeight - viewHeight))
end

return CameraController
