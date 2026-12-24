--!strict
-- Sprite: creates ImageLabels. Shows a coloured box until AssetConfig has an image ID.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local AssetConfig = require(Astraria.Config.AssetConfig)

export type SpriteInfo = {
	X: number,
	Y: number,
	W: number,
	H: number,
	Color: Color3,
	Color2: Color3?,
	Transparency: number?,
	Round: boolean?,
	Asset: string?,
}

local Sprite = {}

function Sprite.new(info: SpriteInfo, parent: Instance, zIndex: number): ImageLabel
	local label = Instance.new("ImageLabel")
	label.Name = info.Asset or "Box"
	label.Position = UDim2.fromOffset(info.X, info.Y)
	label.Size = UDim2.fromOffset(info.W, info.H)
	label.BorderSizePixel = 0
	label.ZIndex = zIndex

	local image = if info.Asset then AssetConfig[info.Asset] else nil
	if image and image ~= "" then
		label.Image = image
		label.ImageTransparency = info.Transparency or 0
		label.ResampleMode = Enum.ResamplerMode.Pixelated -- keeps pixel art sharp
		label.BackgroundTransparency = 1
	else
		label.Image = ""
		label.BackgroundColor3 = info.Color
		label.BackgroundTransparency = info.Transparency or 0
		if info.Color2 then
			label.BackgroundColor3 = Color3.new(1, 1, 1)
			local gradient = Instance.new("UIGradient")
			gradient.Color = ColorSequence.new(info.Color, info.Color2)
			gradient.Rotation = 90
			gradient.Parent = label
		end
		if info.Round then
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0.5, 0)
			corner.Parent = label
		end
	end

	label.Parent = parent
	return label
end

return Sprite
