--!strict
-- TouchControls: move pad, attack, jump and dash buttons for phones and tablets.
-- The skill buttons are in CombatHud.
-- The move pad is one area: slide the thumb left or right without lifting it.

local UserInputService = game:GetService("UserInputService")

local InputController = require(script.Parent.InputController)

local TouchControls = {}

local PAD_WIDTH, PAD_HEIGHT = 230, 110
local NAVY = Color3.fromRGB(16, 20, 48)
local GOLD = Color3.fromRGB(222, 178, 92)

local function makeButton(parent: Instance, name: string, text: string, size: number, position: UDim2): TextLabel
	local button = Instance.new("TextLabel")
	button.Name = name
	button.Active = true
	button.AnchorPoint = Vector2.new(1, 1)
	button.Position = position
	button.Size = UDim2.fromOffset(size, size)
	button.BackgroundColor3 = NAVY
	button.BackgroundTransparency = 0.35
	button.Font = Enum.Font.Arcade
	button.Text = text
	button.TextColor3 = Color3.new(1, 1, 1)
	button.TextSize = math.min(20, math.floor(size * 0.8 / #text)) -- long words get smaller text

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0.5, 0)
	corner.Parent = button

	local stroke = Instance.new("UIStroke")
	stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	stroke.Color = GOLD
	stroke.Thickness = 3
	stroke.Parent = button

	button.Parent = parent
	return button
end

-- onVisibleChanged tells the HUD to make room for the touch buttons.
function TouchControls.Start(playerGui: PlayerGui, onVisibleChanged: (boolean) -> ())
	local gui = Instance.new("ScreenGui")
	gui.Name = "TouchControls"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 20
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets -- stays away from notches

	-- Everything goes in one holder, so one UIScale resizes all buttons
	local holder = Instance.new("Frame")
	holder.Name = "Holder"
	holder.BackgroundTransparency = 1
	holder.Parent = gui
	local uiScale = Instance.new("UIScale")
	uiScale.Parent = holder

	local function resize()
		local screen = gui.AbsoluteSize
		local scale = math.clamp(screen.Y / 540, 0.65, 1.6)
		uiScale.Scale = scale
		holder.Size = UDim2.fromOffset(screen.X / scale, screen.Y / scale)
	end
	gui:GetPropertyChangedSignal("AbsoluteSize"):Connect(resize)

	-- Move pad
	local pad = Instance.new("Frame")
	pad.Name = "MovePad"
	pad.Active = true
	pad.AnchorPoint = Vector2.new(0, 1)
	pad.Position = UDim2.new(0, 24, 1, -24)
	pad.Size = UDim2.fromOffset(PAD_WIDTH, PAD_HEIGHT)
	pad.BackgroundTransparency = 1
	pad.Parent = holder
	local leftArrow = makeButton(pad, "Left", "<", 100, UDim2.fromOffset(100, 105))
	local rightArrow = makeButton(pad, "Right", ">", 100, UDim2.fromOffset(225, 105))
	leftArrow.Active = false -- the pad behind them receives the touch
	rightArrow.Active = false
	leftArrow.TextSize = 40
	rightArrow.TextSize = 40

	local padTouch: InputObject? = nil

	local function setPadDirection(direction: string?)
		local arrows: { [string]: TextLabel } = { Left = leftArrow, Right = rightArrow }
		for name, arrow in arrows do
			if name == direction then
				InputController.Begin(name, "TouchPad")
				arrow.BackgroundTransparency = 0.1
			else
				InputController.End(name, "TouchPad")
				arrow.BackgroundTransparency = 0.35
			end
		end
	end

	local function updatePad(input: InputObject)
		local middle = pad.AbsolutePosition.X + pad.AbsoluteSize.X / 2
		setPadDirection(if input.Position.X < middle then "Left" else "Right")
	end

	pad.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch
			and input.UserInputState == Enum.UserInputState.Begin
			and padTouch == nil
		then
			padTouch = input
			updatePad(input)
		end
	end)

	-- Attack, jump and dash
	local buttonTouches: { [InputObject]: () -> () } = {}

	local function bindButton(button: TextLabel, action: string)
		button.InputBegan:Connect(function(input)
			if input.UserInputType ~= Enum.UserInputType.Touch
				or input.UserInputState ~= Enum.UserInputState.Begin
			then
				return
			end
			InputController.Begin(action, input)
			button.BackgroundTransparency = 0.1
			buttonTouches[input] = function()
				InputController.End(action, input)
				button.BackgroundTransparency = 0.35
			end
		end)
	end
	bindButton(makeButton(holder, "Attack", "ATTACK", 110, UDim2.new(1, -24, 1, -24)), "Attack")
	bindButton(makeButton(holder, "Jump", "JUMP", 84, UDim2.new(1, -146, 1, -24)), "Jump")
	bindButton(makeButton(holder, "Dash", "DASH", 76, UDim2.new(1, -242, 1, -24)), "Dash")

	-- These listen to the whole screen, so a finger that slides off a button still works
	UserInputService.InputChanged:Connect(function(input)
		if input == padTouch then
			updatePad(input)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input == padTouch then
			padTouch = nil
			setPadDirection(nil)
		end
		local release = buttonTouches[input]
		if release then
			buttonTouches[input] = nil
			release()
		end
	end)

	-- Show for touch, hide when a keyboard is used
	local function hideAndRelease()
		gui.Enabled = false
		padTouch = nil
		setPadDirection(nil)
		for input, release in buttonTouches do
			buttonTouches[input] = nil
			release()
		end
	end
	UserInputService.LastInputTypeChanged:Connect(function(inputType)
		if inputType == Enum.UserInputType.Touch then
			gui.Enabled = true
		elseif inputType == Enum.UserInputType.Keyboard and gui.Enabled then
			hideAndRelease()
		end
	end)
	gui.Enabled = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled

	gui:GetPropertyChangedSignal("Enabled"):Connect(function()
		onVisibleChanged(gui.Enabled)
	end)
	onVisibleChanged(gui.Enabled)

	gui.Parent = playerGui
	resize()
end

return TouchControls
