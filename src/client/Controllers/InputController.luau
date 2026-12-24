--!strict
-- InputController: collects keyboard and touch input in one place.
-- Other scripts ask "is Left held?" and do not care which device was used.

local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local GameConfig = require(Astraria.Config.GameConfig)

local InputController = {}

local keyToAction: { [Enum.KeyCode]: string } = {}
for action, keys in GameConfig.Keys do
	for _, key in keys do
		keyToAction[key] = action
	end
end

-- held[action][source] = true. Two sources can hold the same action safely.
local held: { [string]: { [any]: boolean } } = {}
local pressed: { [string]: boolean } = {}

function InputController.Begin(action: string, source: any)
	local sources = held[action]
	if not sources then
		sources = {}
		held[action] = sources
	end
	sources[source] = true
	pressed[action] = true
end

function InputController.End(action: string, source: any)
	local sources = held[action]
	if sources then
		sources[source] = nil
	end
end

function InputController.IsHeld(action: string): boolean
	local sources = held[action]
	return sources ~= nil and next(sources) ~= nil
end

function InputController.GetMove(): number
	local move = 0
	if InputController.IsHeld("Left") then
		move -= 1
	end
	if InputController.IsHeld("Right") then
		move += 1
	end
	return move
end

-- Returns true once for each press.
function InputController.TakePress(action: string): boolean
	local wasPressed = pressed[action] == true
	pressed[action] = nil
	return wasPressed
end

-- One quick press without holding (used by the skill buttons).
function InputController.Tap(action: string)
	pressed[action] = true
end

-- Lets go of everything, so the hero does not keep running by itself.
function InputController.ReleaseAll()
	table.clear(held)
	table.clear(pressed)
end

function InputController.Start()
	UserInputService.InputBegan:Connect(function(input, gameProcessed)
		if gameProcessed then
			return -- the player is typing or using a menu
		end
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			InputController.Begin("Attack", "Mouse")
			return
		end
		local action = keyToAction[input.KeyCode]
		if action then
			InputController.Begin(action, input.KeyCode)
		end
	end)

	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			InputController.End("Attack", "Mouse")
			return
		end
		local action = keyToAction[input.KeyCode]
		if action then
			InputController.End(action, input.KeyCode)
		end
	end)

	UserInputService.WindowFocusReleased:Connect(InputController.ReleaseAll)
	UserInputService.TextBoxFocused:Connect(InputController.ReleaseAll)
	GuiService.MenuOpened:Connect(InputController.ReleaseAll)
end

return InputController
