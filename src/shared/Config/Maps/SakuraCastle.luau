--!strict
-- SakuraCastle: the first map. X goes right, Y goes DOWN. (0, 0) is the top left.
-- Solids  = things the player collides with.
--           Kind "Solid"  : blocks from every side.
--           Kind "OneWay" : can jump up through it, then stand on top.
-- Layers  = pictures only, no collision. A smaller Parallax looks further away.

local GROUND_Y = 1040
local MAP_WIDTH = 4800
local MAP_HEIGHT = 1200
local LAYER_HEIGHT = 540 -- background layers are 540 tall; their ground line is near 380

local rgb = Color3.fromRGB

export type Box = {
	X: number,
	Y: number,
	W: number,
	H: number,
	Color: Color3,
	Color2: Color3?, -- if set, makes a top-to-bottom gradient
	Transparency: number?,
	Round: boolean?,
	Asset: string?, -- key in AssetConfig
}
export type Solid = Box & { Kind: string }
export type Layer = { Name: string, Parallax: number, Boxes: { Box } }
export type Point = { X: number, Y: number }
export type EnemySpawn = { Enemy: string, X: number, Y: number }

-------------------------------------------------------------------------------
-- Collision
-------------------------------------------------------------------------------
local solids: { Solid } = {}

local function ground(x: number, width: number)
	table.insert(solids, {
		Kind = "Solid", Asset = "Ground",
		X = x, Y = GROUND_Y, W = width, H = MAP_HEIGHT - GROUND_Y,
		Color = rgb(62, 74, 104), Color2 = rgb(24, 28, 52),
	})
end

local function block(x: number, width: number, height: number)
	table.insert(solids, {
		Kind = "Solid", Asset = "StoneBlock",
		X = x, Y = GROUND_Y - height, W = width, H = height,
		Color = rgb(92, 102, 134), Color2 = rgb(58, 66, 98),
	})
end

local function platform(x: number, heightAboveGround: number, width: number)
	table.insert(solids, {
		Kind = "OneWay", Asset = "WoodPlatform",
		X = x, Y = GROUND_Y - heightAboveGround, W = width, H = 18,
		Color = rgb(168, 84, 66), Color2 = rgb(104, 46, 48),
	})
end

ground(0, 1500)
ground(1680, 1420) -- the gap before this is a pit
ground(3320, 1480) -- second pit

block(860, 120, 60)
block(980, 120, 110)
block(2500, 110, 80)
block(4120, 100, 60)
block(4220, 100, 120)
block(4320, 100, 180)

platform(520, 110, 200)
platform(1505, 120, 170) -- bridge over the first pit
platform(1960, 110, 180)
platform(2170, 220, 180)
platform(2380, 330, 260)
platform(3110, 90, 190)
platform(3560, 110, 180)
platform(3790, 220, 200)

-------------------------------------------------------------------------------
-- Scenery
-------------------------------------------------------------------------------
local function lantern(boxes: { Box }, x: number, groundY: number)
	table.insert(boxes, { X = x - 3, Y = groundY - 96, W = 6, H = 96, Color = rgb(44, 32, 48) })
	table.insert(boxes, { X = x - 36, Y = groundY - 128, W = 72, H = 72, Round = true, Color = rgb(255, 170, 80), Transparency = 0.82 })
	table.insert(boxes, { X = x - 13, Y = groundY - 112, W = 26, H = 36, Asset = "Lantern", Color = rgb(255, 204, 112), Color2 = rgb(236, 104, 62) })
end

local function sakuraTree(boxes: { Box }, x: number, groundY: number, size: number)
	table.insert(boxes, { X = x - 9 * size, Y = groundY - 130 * size, W = 18 * size, H = 130 * size, Color = rgb(74, 48, 62) })
	table.insert(boxes, { X = x - 100 * size, Y = groundY - 200 * size, W = 120 * size, H = 100 * size, Round = true, Color = rgb(196, 104, 150) })
	table.insert(boxes, { X = x - 20 * size, Y = groundY - 206 * size, W = 125 * size, H = 100 * size, Round = true, Color = rgb(214, 122, 166) })
	table.insert(boxes, { X = x - 60 * size, Y = groundY - 250 * size, W = 125 * size, H = 105 * size, Round = true, Color = rgb(238, 156, 192), Asset = "SakuraTree" })
end

local function castle(boxes: { Box }, x: number, groundY: number)
	local wall, roof, window = rgb(112, 112, 156), rgb(46, 44, 86), rgb(255, 206, 120)
	table.insert(boxes, { X = x - 170, Y = groundY - 60, W = 340, H = 60, Color = rgb(70, 72, 112), Asset = "Castle" })
	-- three floors, each one smaller than the floor below
	for floor = 0, 2 do
		local width = 250 - floor * 62
		local bottom = groundY - 60 - floor * 74
		table.insert(boxes, { X = x - width / 2, Y = bottom - 58, W = width, H = 58, Color = wall })
		for offset = -1, 1 do
			table.insert(boxes, { X = x + offset * width * 0.3 - 6, Y = bottom - 40, W = 12, H = 20, Color = window })
		end
		table.insert(boxes, { X = x - width / 2 - 24, Y = bottom - 72, W = width + 48, H = 16, Color = roof })
		table.insert(boxes, { X = x - width / 2 + 4, Y = bottom - 82, W = width - 8, H = 12, Color = roof })
	end
end

-- Layer 1: moon and stars
local sky: { Box } = {
	{ X = 830, Y = 30, W = 190, H = 190, Round = true, Color = rgb(190, 205, 255), Transparency = 0.86 },
	{ X = 865, Y = 65, W = 120, H = 120, Round = true, Color = rgb(250, 244, 214), Asset = "Moon" },
}
local random = Random.new(7) -- fixed seed, so the stars are always the same
for _ = 1, 45 do
	local size = random:NextInteger(2, 4)
	table.insert(sky, {
		X = random:NextInteger(0, 1560), Y = random:NextInteger(5, 260), W = size, H = size,
		Color = rgb(226, 232, 255), Transparency = random:NextNumber(0.1, 0.6),
	})
end

-- Layer 2: mountains
local mountains: { Box } = {}
for index = 0, 7 do
	local height = if index % 2 == 0 then 210 else 150
	table.insert(mountains, {
		X = -120 + index * 290, Y = 420 - height, W = 420, H = height * 2, Round = true,
		Color = rgb(44, 48, 98), Color2 = rgb(28, 30, 68), Asset = "Mountain",
	})
end

-- Layer 3: castle and waterfall
local far: { Box } = {
	{ X = 1010, Y = 150, W = 270, H = 330, Color = rgb(38, 42, 80), Color2 = rgb(26, 30, 62) },
	{ X = 1100, Y = 158, W = 78, H = 322, Color = rgb(196, 228, 255), Color2 = rgb(96, 150, 220), Transparency = 0.15, Asset = "Waterfall" },
	{ X = 1078, Y = 366, W = 122, H = 34, Round = true, Color = rgb(226, 242, 255), Transparency = 0.5 },
	{ X = 0, Y = 395, W = 3000, H = 145, Color = rgb(30, 32, 66), Color2 = rgb(20, 22, 48) },
}
castle(far, 560, 396)
castle(far, 1960, 396)

-- Layer 4: trees behind the path
local near: { Box } = {}
for index = 0, 7 do
	sakuraTree(near, 140 + index * 520, 430, if index % 2 == 0 then 1 else 0.8)
end

-- World scenery: moves together with the player (Parallax 1)
local scenery: { Box } = {}
for _, x in { 260, 760, 1420, 1760, 2300, 2760, 3040, 3400, 4020, 4560 } do
	lantern(scenery, x, GROUND_Y)
end
sakuraTree(scenery, 420, GROUND_Y, 1.1)
sakuraTree(scenery, 2880, GROUND_Y, 1.2)
sakuraTree(scenery, 4660, GROUND_Y, 1.1)

return {
	Name = "Sakura Castle",
	Width = MAP_WIDTH,
	Height = MAP_HEIGHT,
	LayerHeight = LAYER_HEIGHT,
	KillY = MAP_HEIGHT + 80, -- falling below this respawns the player
	PitY = GROUND_Y + 20, -- feet below this means the player is inside a pit

	SkyTop = rgb(12, 14, 44),
	SkyBottom = rgb(74, 58, 122),

	-- When the player falls, use the last checkpoint on the left. The first is the start.
	Checkpoints = {
		{ X = 160, Y = GROUND_Y },
		{ X = 1400, Y = GROUND_Y },
		{ X = 1740, Y = GROUND_Y },
		{ X = 3000, Y = GROUND_Y },
		{ X = 3380, Y = GROUND_Y },
	} :: { Point },

	-- X, Y = where the enemy's feet stand. Enemy = key in EnemyConfig
	EnemySpawns = {
		{ Enemy = "InkImp", X = 640, Y = GROUND_Y },
		{ Enemy = "InkImp", X = 2060, Y = GROUND_Y },
		{ Enemy = "InkImp", X = 2840, Y = GROUND_Y },
	} :: { EnemySpawn },

	Solids = solids,
	Scenery = scenery,
	Layers = {
		{ Name = "Sky", Parallax = 0.03, Boxes = sky },
		{ Name = "Mountains", Parallax = 0.12, Boxes = mountains },
		{ Name = "Far", Parallax = 0.28, Boxes = far },
		{ Name = "Near", Parallax = 0.6, Boxes = near },
	} :: { Layer },
}
