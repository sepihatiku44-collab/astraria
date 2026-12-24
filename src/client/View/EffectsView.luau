--!strict
-- EffectsView: attack boxes, flying projectiles and damage numbers. Pictures only.
-- Labels are created once and reused (pooling), which keeps phones fast.

local Animator = require(script.Parent.Animator)
local Sprite = require(script.Parent.Sprite)

local BOX_COUNT = 16
local NUMBER_COUNT = 24
local NUMBER_LIFE = 0.7
local NUMBER_RISE = 70

local EffectsView = {}
EffectsView.__index = EffectsView

type Box = { Label: ImageLabel, Life: number, MaxLife: number, Delay: number }
type Number = { Label: TextLabel, Life: number, X: number, Y: number }
type Picture = { Animator: Animator.Animator, Delay: number }
type Shot = { Label: ImageLabel, Animator: Animator.Animator?, X: number, Y: number, Speed: number, Left: number }

function EffectsView.new(parent: Frame, mapWidth: number, mapHeight: number)
	local boxes: { Box } = {}
	for _ = 1, BOX_COUNT do
		local label = Sprite.new({ X = 0, Y = 0, W = 10, H = 10, Color = Color3.new(1, 1, 1) }, parent, 20)
		label.Name = "AttackBox"
		label.Visible = false
		table.insert(boxes, { Label = label, Life = 0, MaxLife = 1, Delay = 0 })
	end

	local numbers: { Number } = {}
	for _ = 1, NUMBER_COUNT do
		local label = Instance.new("TextLabel")
		label.Name = "DamageNumber"
		label.AnchorPoint = Vector2.new(0.5, 1)
		label.BackgroundTransparency = 1
		label.Size = UDim2.fromOffset(120, 30)
		label.Font = Enum.Font.Arcade
		label.TextStrokeTransparency = 0.2
		label.Visible = false
		label.ZIndex = 40
		label.Parent = parent
		table.insert(numbers, { Label = label, Life = 0, X = 0, Y = 0 })
	end

	return setmetatable({
		Parent = parent,
		MapWidth = mapWidth, MapHeight = mapHeight,
		Boxes = boxes, NextBox = 1,
		Numbers = numbers, NextNumber = 1,
		Shots = {} :: { [number]: Shot },
		Pictures = {} :: { Picture },
	}, EffectsView)
end

export type EffectsView = typeof(EffectsView.new(nil :: any, 0, 0))

function EffectsView.ToScreen(self: EffectsView, x: number, y: number): UDim2
	return UDim2.fromScale(x / self.MapWidth, y / self.MapHeight)
end

-- Shows a coloured box that fades out. delay = seconds before it appears.
function EffectsView.ShowBox(
	self: EffectsView, x: number, y: number, w: number, h: number, color: Color3, life: number, delay: number
)
	local box = self.Boxes[self.NextBox]
	self.NextBox = self.NextBox % BOX_COUNT + 1
	box.Life, box.MaxLife, box.Delay = life, life, delay
	box.Label.Visible = false
	box.Label.BackgroundColor3 = color
	box.Label.Position = self:ToScreen(x, y)
	box.Label.Size = UDim2.fromOffset(w, h)
end

-- Plays an animated effect once. Returns false if its picture is not uploaded yet.
function EffectsView.ShowPicture(
	self: EffectsView, spriteKey: string, x: number, y: number, facing: number, delay: number
): boolean
	local animator = Animator.new(spriteKey, self.Parent, 20)
	if not animator then
		return false
	end
	animator.Label.Position = self:ToScreen(x, y)
	animator.Label.Visible = false
	animator:SetFacing(facing)
	animator:Play("Play")
	table.insert(self.Pictures, { Animator = animator, Delay = delay })
	return true
end

function EffectsView.ShowNumber(self: EffectsView, x: number, y: number, text: string, color: Color3, size: number)
	local number = self.Numbers[self.NextNumber]
	self.NextNumber = self.NextNumber % NUMBER_COUNT + 1
	number.Life = NUMBER_LIFE
	number.X = x + math.random(-14, 14)
	number.Y = y
	number.Label.Text = text
	number.Label.TextColor3 = color
	number.Label.TextSize = size
	number.Label.Visible = true
end

function EffectsView.AddProjectile(
	self: EffectsView, id: number, x: number, y: number, w: number, h: number,
	speed: number, range: number, color: Color3, spriteKey: string?
)
	self:RemoveProjectile(id)
	local animator = if spriteKey then Animator.new(spriteKey, self.Parent, 19) else nil
	local label
	if animator then
		label = animator.Label
		animator:SetFacing(if speed > 0 then 1 else -1)
		animator:Play("Play")
	else
		label = Sprite.new({ X = 0, Y = 0, W = w, H = h, Color = color, Round = true }, self.Parent, 19)
	end
	label.Name = "Projectile"
	label.Position = self:ToScreen(x, y)
	self.Shots[id] = { Label = label, Animator = animator, X = x, Y = y, Speed = speed, Left = range }
end

function EffectsView.RemoveProjectile(self: EffectsView, id: number)
	local shot = self.Shots[id]
	if shot then
		self.Shots[id] = nil
		shot.Label:Destroy()
	end
end

function EffectsView.Update(self: EffectsView, dt: number)
	for _, box in self.Boxes do
		if box.Delay > 0 then
			box.Delay -= dt
		elseif box.Life > 0 then
			box.Life = math.max(0, box.Life - dt)
			box.Label.Visible = box.Life > 0
			box.Label.BackgroundTransparency = 1 - 0.65 * box.Life / box.MaxLife
		end
	end

	for index = #self.Pictures, 1, -1 do
		local picture = self.Pictures[index]
		if picture.Delay > 0 then
			picture.Delay -= dt
		else
			picture.Animator.Label.Visible = true
			picture.Animator:Update(dt)
			if picture.Animator:IsFinished() then
				picture.Animator.Label:Destroy()
				table.remove(self.Pictures, index)
			end
		end
	end

	for _, number in self.Numbers do
		if number.Life > 0 then
			number.Life = math.max(0, number.Life - dt)
			local progress = 1 - number.Life / NUMBER_LIFE
			number.Label.Visible = number.Life > 0
			number.Label.Position = self:ToScreen(number.X, number.Y - NUMBER_RISE * progress)
			number.Label.TextTransparency = progress * progress
		end
	end

	for id, shot in self.Shots do
		local distance = shot.Speed * dt
		shot.X += distance
		shot.Left -= math.abs(distance)
		shot.Label.Position = self:ToScreen(shot.X, shot.Y)
		if shot.Animator then
			shot.Animator:Update(dt)
		end
		if shot.Left <= 0 then
			self:RemoveProjectile(id)
		end
	end
end

return EffectsView
