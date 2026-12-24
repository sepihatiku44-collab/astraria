--!strict
-- MapView: draws the map and moves its layers with the camera.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local GameConfig = require(Astraria.Config.GameConfig)
local Sprite = require(script.Parent.Sprite)

local MapView = {}
MapView.__index = MapView

local function makeLayer(name: string, parent: Instance, zIndex: number, width: number, height: number): Frame
	local layer = Instance.new("Frame")
	layer.Name = name
	layer.BackgroundTransparency = 1
	layer.Size = UDim2.fromOffset(width, height)
	layer.ZIndex = zIndex
	layer.Parent = parent
	return layer
end

function MapView.new(map: any, playerGui: PlayerGui)
	local gui = Instance.new("ScreenGui")
	gui.Name = "GameView"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 0
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ScreenInsets = Enum.ScreenInsets.None -- cover the whole screen

	-- Stage = the visible area, measured in game units. UIScale fits it to the screen.
	local stage = Instance.new("Frame")
	stage.Name = "Stage"
	stage.BorderSizePixel = 0
	stage.BackgroundColor3 = Color3.new(1, 1, 1)
	stage.ClipsDescendants = true
	stage.Parent = gui

	local uiScale = Instance.new("UIScale")
	uiScale.Parent = stage

	local skyGradient = Instance.new("UIGradient")
	skyGradient.Color = ColorSequence.new(map.SkyTop, map.SkyBottom)
	skyGradient.Rotation = 90
	skyGradient.Parent = stage

	local layers = {}
	for index, layerInfo in map.Layers do
		local frame = makeLayer(layerInfo.Name, stage, index, map.Width, map.LayerHeight)
		for boxIndex, box in layerInfo.Boxes do
			Sprite.Draw(box, frame, boxIndex)
		end
		table.insert(layers, { Frame = frame, Parallax = layerInfo.Parallax })
	end

	-- World = everything at the same depth as the player
	local world = makeLayer("World", stage, 100, map.Width, map.Height)
	local scenery = makeLayer("Scenery", world, 1, map.Width, map.Height)
	for index, box in map.Scenery do
		Sprite.Draw(box, scenery, index)
	end
	local solids = makeLayer("Solids", world, 2, map.Width, map.Height)
	for index, box in map.Solids do
		Sprite.Draw(box, solids, index)
	end
	local actors = makeLayer("Actors", world, 3, map.Width, map.Height)

	gui.Parent = playerGui

	return setmetatable({
		Map = map,
		Gui = gui,
		Stage = stage,
		UIScale = uiScale,
		Layers = layers,
		World = world,
		Actors = actors, -- players and enemies go in here
		ViewWidth = 960,
		ViewHeight = GameConfig.ViewHeight,
	}, MapView)
end

export type MapView = typeof(MapView.new(nil :: any, nil :: any))

-- Fits the stage to the current screen size.
function MapView.UpdateSize(self: MapView)
	local screen = self.Gui.AbsoluteSize
	if screen.X < 1 or screen.Y < 1 then
		return
	end
	local scale = math.max(screen.Y / GameConfig.ViewHeight, screen.X / GameConfig.MaxViewWidth)
	self.UIScale.Scale = scale
	self.ViewWidth = math.ceil(screen.X / scale)
	self.ViewHeight = math.ceil(screen.Y / scale)
	self.Stage.Size = UDim2.fromOffset(self.ViewWidth, self.ViewHeight)
end

-- Moves every layer to match the camera.
-- We use Scale instead of Offset because Offset only accepts whole numbers,
-- which would make movement look shaky.
function MapView.UpdateCamera(self: MapView, cameraX: number, cameraY: number)
	local viewW, viewH = self.ViewWidth, self.ViewHeight
	self.World.Position = UDim2.fromScale(-cameraX / viewW, -cameraY / viewH)

	local distanceFromBottom = math.max(0, self.Map.Height - viewH) - cameraY
	for _, layer in self.Layers do
		local x = -cameraX * layer.Parallax
		local y = viewH - self.Map.LayerHeight + distanceFromBottom * layer.Parallax
		layer.Frame.Position = UDim2.fromScale(x / viewW, y / viewH)
	end
end

return MapView
