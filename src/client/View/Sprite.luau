--!strict
-- Sprite: creates ImageLabels. Shows coloured boxes until AssetConfig has the image IDs.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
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
	Art: string?, -- key in ArtConfig.Images
	ArtMode: string?, -- "Tile", "Crop", "Ends", or nil = the whole picture
	Fallback: { SpriteInfo }?, -- boxes to draw while there is no picture
}

local Sprite = {}

-- Returns the image ID of a sheet, or nil if it is not uploaded yet.
function Sprite.GetSheet(sheet: string): string?
	local id = AssetConfig[sheet]
	return if id and id ~= "" then id else nil
end

-- A plain coloured box.
function Sprite.new(info: SpriteInfo, parent: Instance, zIndex: number): ImageLabel
	local label = Instance.new("ImageLabel")
	label.Name = info.Art or "Box"
	label.Position = UDim2.fromOffset(info.X, info.Y)
	label.Size = UDim2.fromOffset(info.W, info.H)
	label.BorderSizePixel = 0
	label.ZIndex = zIndex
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
	label.Parent = parent
	return label
end

-- An empty label for a piece of a sprite sheet.
function Sprite.NewImage(sheetId: string, parent: Instance, zIndex: number): ImageLabel
	local label = Instance.new("ImageLabel")
	label.BackgroundTransparency = 1
	label.BorderSizePixel = 0
	label.Image = sheetId
	label.ResampleMode = Enum.ResamplerMode.Pixelated -- keeps pixel art sharp
	label.ZIndex = zIndex
	label.Parent = parent
	return label
end

-- Draws one map object: its picture if uploaded, otherwise its placeholder boxes.
function Sprite.Draw(info: SpriteInfo, parent: Instance, zIndex: number)
	local art = if info.Art then ArtConfig.Images[info.Art] else nil
	local sheetId = if art then Sprite.GetSheet(art.Sheet) else nil
	if not art or not sheetId then
		for _, box in info.Fallback or { info } do
			Sprite.new(box, parent, zIndex)
		end
		return
	end

	local scale = ArtConfig.Scale
	-- Places a part of the picture. All numbers are in art pixels.
	local function piece(offsetX: number, sourceX: number, width: number, height: number)
		local label = Sprite.NewImage(sheetId, parent, zIndex)
		label.Name = info.Art or "Art"
		label.Position = UDim2.fromOffset(info.X + offsetX * scale, info.Y)
		label.Size = UDim2.fromOffset(width * scale, height * scale)
		label.ImageRectOffset = Vector2.new(art.X + sourceX, art.Y)
		label.ImageRectSize = Vector2.new(width, height)
	end

	local width, height = info.W / scale, info.H / scale
	if info.ArtMode == "Tile" then
		for offset = 0, width - 1, art.W do
			piece(offset, 0, math.min(art.W, width - offset), art.H)
		end
	elseif info.ArtMode == "Crop" then
		piece(0, 0, math.min(width, art.W), math.min(height, art.H))
	elseif info.ArtMode == "Ends" then
		local left = math.floor(width / 2)
		local right = width - left
		piece(0, 0, left, art.H)
		piece(left, art.W - right, right, art.H)
	else
		piece(0, 0, art.W, art.H)
	end
end

return Sprite
