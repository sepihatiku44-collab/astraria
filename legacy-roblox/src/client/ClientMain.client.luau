--!strict
-- ClientMain: starts the client and runs the game loop.

local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local Workspace = game:GetService("Workspace")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local GameConfig = require(Astraria:WaitForChild("Config"):WaitForChild("GameConfig"))
local PlayerBody = require(Astraria:WaitForChild("Shared"):WaitForChild("PlayerBody"))

local Controllers = script.Parent:WaitForChild("Controllers")
local View = script.Parent:WaitForChild("View")
local InputController = require(Controllers:WaitForChild("InputController"))
local CameraController = require(Controllers:WaitForChild("CameraController"))
local TouchControls = require(Controllers:WaitForChild("TouchControls"))
for _, name in { "Sprite", "Animator", "EffectsView", "EnemyView", "CombatHud" } do
	View:WaitForChild(name) -- CombatController needs these
end
local CombatController = require(Controllers:WaitForChild("CombatController"))
local MapView = require(View:WaitForChild("MapView"))
local PlayerView = require(View:WaitForChild("PlayerView"))

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui") :: PlayerGui

-------------------------------------------------------------------------------
-- Turn off the default Roblox controls, UI and camera
-------------------------------------------------------------------------------
GuiService.TouchControlsEnabled = false
playerGui.ScreenOrientation = Enum.ScreenOrientation.LandscapeSensor

local function lockCamera()
	local camera = Workspace.CurrentCamera
	if camera then
		camera.CameraType = Enum.CameraType.Scriptable
	end
end
lockCamera()
Workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(lockCamera)

-- These calls can fail while Roblox is still loading, so try again a few times
task.spawn(function()
	for _ = 1, 20 do
		local ok = pcall(function()
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false)
			StarterGui:SetCore("ResetButtonCallback", false)
		end)
		if ok then
			return
		end
		task.wait(0.5)
	end
	warn("[Astraria] Could not hide the default Roblox UI")
end)

-------------------------------------------------------------------------------
-- Create the game
-------------------------------------------------------------------------------
local maps = Astraria.Config:WaitForChild("Maps")
local map = require(maps:WaitForChild(GameConfig.StartMap)) :: any

local hero = require(Astraria.Config:WaitForChild("HeroConfig"))[GameConfig.StartHero]
local body = PlayerBody.new(map)
local mapView = MapView.new(map, playerGui)
local playerView = PlayerView.new(mapView.Actors, hero.Sprite, body.W, body.H, map.Width, map.Height)
local camera = CameraController.new(map.Width, map.Height)

InputController.Start()
local combat = CombatController.new(map, body, playerView, camera, mapView.Actors, playerGui)
TouchControls.Start(playerGui, function(visible)
	combat.Hud:SetTouchLayout(visible)
end)

local debugLabel: TextLabel? = nil
if GameConfig.ShowDebug then
	local gui = Instance.new("ScreenGui")
	gui.Name = "Debug"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 50
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Position = UDim2.fromOffset(12, 6)
	label.Size = UDim2.fromOffset(460, 20)
	label.Font = Enum.Font.Code
	label.TextColor3 = Color3.new(1, 1, 1)
	label.TextStrokeTransparency = 0.4
	label.TextSize = 16
	label.TextXAlignment = Enum.TextXAlignment.Left
	label.Parent = gui
	gui.Parent = playerGui
	debugLabel = label
end

-------------------------------------------------------------------------------
-- Game loop
-------------------------------------------------------------------------------
local STEP = GameConfig.PhysicsStep
local accumulator = 0
local lastRespawns = body.Respawns
local smoothFps = 60

RunService.RenderStepped:Connect(function(dt: number)
	accumulator += math.min(dt, GameConfig.MaxFrameTime)

	-- Physics runs in equal steps, so 30 FPS and 144 FPS play the same
	while accumulator >= STEP do
		accumulator -= STEP
		local jumpPressed = InputController.TakePress("Jump")
		local dashPressed = InputController.TakePress("Dash")
		body:Step(STEP, {
			Move = if combat.Alive then InputController.GetMove() else 0,
			JumpPressed = jumpPressed and combat.Alive,
			JumpHeld = InputController.IsHeld("Jump"),
			DashPressed = dashPressed and combat.Alive,
		})
	end

	combat:Update(dt)

	if body.Respawns ~= lastRespawns then
		lastRespawns = body.Respawns
		camera:Snap()
	end

	-- Draw between the last two physics steps for smooth motion
	local alpha = accumulator / STEP
	local x = body.PreviousX + (body.X - body.PreviousX) * alpha
	local y = body.PreviousY + (body.Y - body.PreviousY) * alpha

	mapView:UpdateSize()
	camera:Update(dt, x + body.W / 2, y + body.H / 2, body.Facing, mapView.ViewWidth, mapView.ViewHeight)
	mapView:UpdateCamera(camera.X, camera.Y)
	playerView:Update(dt, x, y, body.Facing, body.State)

	if debugLabel then
		smoothFps += (1 / math.max(dt, 0.001) - smoothFps) * 0.05
		debugLabel.Text = string.format("FPS %d | %s | X %d Y %d", smoothFps, body.State, x, y)
	end
end)
