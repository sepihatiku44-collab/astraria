--!strict
-- CombatHud: simple HP bar, energy bar and skill buttons for testing.
-- The full HUD with hero cards comes in Phase 5.

local Sprite = require(script.Parent.Sprite)

local SLOTS = {
	{ Slot = "Skill1", Key = "Z" },
	{ Slot = "Skill2", Key = "X" },
	{ Slot = "Skill3", Key = "C" },
	{ Slot = "Ultimate", Key = "V" },
}
local BUTTON_SIZE, BUTTON_GAP = 72, 12
local NAVY = Color3.fromRGB(16, 20, 48)
local GOLD = Color3.fromRGB(222, 178, 92)

local CombatHud = {}
CombatHud.__index = CombatHud

local function makeText(parent: Instance, name: string, size: number): TextLabel
	local label = Instance.new("TextLabel")
	label.Name = name
	label.BackgroundTransparency = 1
	label.Size = UDim2.fromScale(1, 1)
	label.Font = Enum.Font.Arcade
	label.TextColor3 = Color3.new(1, 1, 1)
	label.TextSize = size
	label.TextStrokeTransparency = 0.4
	label.ZIndex = 5
	label.Parent = parent
	return label
end

local function makeBar(parent: Instance, y: number, height: number, color: Color3): (ImageLabel, TextLabel)
	local back = Sprite.new({ X = 16, Y = y, W = 260, H = height, Color = NAVY, Transparency = 0.2 }, parent, 1)
	local fill = Sprite.new({ X = 0, Y = 0, W = 0, H = 0, Color = color }, back, 1)
	fill.Size = UDim2.fromScale(0, 1)
	return fill, makeText(back, "Value", 14)
end

-- onPress(slot) runs when a skill button is tapped or clicked.
function CombatHud.new(playerGui: PlayerGui, onPress: (string) -> ())
	local gui = Instance.new("ScreenGui")
	gui.Name = "CombatHud"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 10
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets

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

	local hpFill, hpText = makeBar(holder, 34, 22, Color3.fromRGB(86, 200, 110))
	local energyFill, energyText = makeBar(holder, 60, 16, Color3.fromRGB(255, 190, 80))

	local row = Instance.new("Frame")
	row.Name = "Skills"
	row.BackgroundTransparency = 1
	row.Size = UDim2.fromOffset(#SLOTS * (BUTTON_SIZE + BUTTON_GAP) - BUTTON_GAP, BUTTON_SIZE)
	row.Parent = holder

	local buttons = {}
	for index, info in SLOTS do
		local button = Sprite.new({
			X = (index - 1) * (BUTTON_SIZE + BUTTON_GAP), Y = 0, W = BUTTON_SIZE, H = BUTTON_SIZE,
			Color = NAVY, Transparency = 0.25,
		}, row, 1)
		button.Name = info.Slot
		button.Active = true
		local stroke = Instance.new("UIStroke")
		stroke.Color = GOLD
		stroke.Thickness = 2
		stroke.Parent = button

		-- Dark cover that shrinks while the skill is cooling down
		local cover = Sprite.new({ X = 0, Y = 0, W = 0, H = 0, Color = Color3.new(0, 0, 0), Transparency = 0.4 }, button, 1)
		cover.Name = "Cooldown"
		cover.AnchorPoint = Vector2.new(0, 1)
		cover.Position = UDim2.fromScale(0, 1)

		button.InputBegan:Connect(function(input)
			if input.UserInputState == Enum.UserInputState.Begin
				and (input.UserInputType == Enum.UserInputType.Touch
					or input.UserInputType == Enum.UserInputType.MouseButton1)
			then
				onPress(info.Slot)
			end
		end)
		buttons[info.Slot] = { Key = info.Key, Cover = cover, Text = makeText(button, "Label", 24), Stroke = stroke }
	end

	local message = makeText(holder, "Message", 40)
	message.Visible = false

	gui.Parent = playerGui
	resize()

	local self = setmetatable({
		Gui = gui, Row = row, Buttons = buttons, Message = message,
		HpFill = hpFill, HpText = hpText, EnergyFill = energyFill, EnergyText = energyText,
	}, CombatHud)
	self:SetTouchLayout(false)
	return self
end

export type CombatHud = typeof(CombatHud.new(nil :: any, nil :: any))

-- Phone: above the attack button on the right. PC: bottom centre.
function CombatHud.SetTouchLayout(self: CombatHud, touch: boolean)
	if touch then
		self.Row.AnchorPoint = Vector2.new(1, 1)
		self.Row.Position = UDim2.new(1, -24, 1, -150)
	else
		self.Row.AnchorPoint = Vector2.new(0.5, 1)
		self.Row.Position = UDim2.new(0.5, 0, 1, -20)
	end
end

function CombatHud.SetVitals(self: CombatHud, hp: number, maxHp: number, energy: number, maxEnergy: number)
	self.HpFill.Size = UDim2.fromScale(math.clamp(hp / maxHp, 0, 1), 1)
	self.HpText.Text = `HP {hp}/{maxHp}`
	self.EnergyFill.Size = UDim2.fromScale(math.clamp(energy / maxEnergy, 0, 1), 1)
	self.EnergyText.Text = `ENERGY {energy}%`
end

function CombatHud.SetSkill(self: CombatHud, slot: string, remaining: number, cooldown: number, usable: boolean)
	local button = self.Buttons[slot]
	button.Cover.Size = UDim2.fromScale(1, if usable then math.clamp(remaining / cooldown, 0, 1) else 1)
	button.Text.Text = if remaining > 0 then string.format("%.1f", remaining) else button.Key
	button.Stroke.Thickness = if usable and remaining <= 0 then 3 else 1
end

function CombatHud.ShowMessage(self: CombatHud, text: string?)
	self.Message.Visible = text ~= nil
	self.Message.Text = text or ""
end

return CombatHud
