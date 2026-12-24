# Astraria: semua skrip (sampai Phase 2)

Kalau kau buka `Astraria.rbxlx`, semua skrip ni dah siap dipasang. Guna fail ni kalau nak pasang sendiri dalam place lain.

## Setup manual

1. Dalam **Explorer**, buat folder ikut "Lokasi" setiap skrip (klik **+** > Folder). Nama mesti sama tepat, termasuk huruf besar.
2. Buat skrip ikut "Jenis", tukar nama, padam isi asal, kemudian paste kod.
3. Klik **Players**, kemudian dalam **Properties** matikan **CharacterAutoLoads**.
4. Klik **StarterPlayer**, kemudian matikan **EnableMouseLockOption**.
5. Klik **StarterGui**, kemudian set **ScreenOrientation** kepada **LandscapeSensor**.

Folder `Remotes` dibuat sendiri oleh server masa game jalan. Jangan buat manual.

## 1. ArtConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- ArtConfig: where every picture is inside the two sprite sheets.
-- Made by art/build.py. Do not edit by hand.

export type Image = { Sheet: string, X: number, Y: number, W: number, H: number }
export type Clip = { Loop: boolean, Times: { number }, Frames: { { number } } }
export type Sprite = { Sheet: string, W: number, H: number, Clips: { [string]: Clip } }

local ArtConfig = {
	Scale = 2, -- one art pixel = 2 game units

	Sprites = {
		Toma = {
			Sheet = "Characters", W = 96, H = 52,
			Clips = {
				Idle = { Loop = true, Times = { 0.22, 0.22, 0.22, 0.22 }, Frames = { { 2, 2 }, { 100, 2 }, { 198, 2 }, { 296, 2 } } },
				Run = { Loop = true, Times = { 0.08, 0.08, 0.08, 0.08, 0.08, 0.08 }, Frames = { { 394, 2 }, { 492, 2 }, { 590, 2 }, { 688, 2 }, { 786, 2 }, { 884, 2 } } },
				Jump = { Loop = false, Times = { 0.1 }, Frames = { { 2, 56 } } },
				Fall = { Loop = false, Times = { 0.1 }, Frames = { { 100, 56 } } },
				Dash = { Loop = false, Times = { 0.1 }, Frames = { { 198, 56 } } },
				AttackA = { Loop = false, Times = { 0.05, 0.07, 0.2 }, Frames = { { 296, 56 }, { 394, 56 }, { 492, 56 } } },
				AttackB = { Loop = false, Times = { 0.05, 0.07, 0.2 }, Frames = { { 590, 56 }, { 688, 56 }, { 786, 56 } } },
				Cast = { Loop = false, Times = { 0.12, 0.1, 0.3 }, Frames = { { 884, 56 }, { 2, 110 }, { 100, 110 } } },
				Hurt = { Loop = false, Times = { 0.25 }, Frames = { { 198, 110 } } },
				Dead = { Loop = false, Times = { 1 }, Frames = { { 296, 110 } } },
			},
		},
		InkImp = {
			Sheet = "Characters", W = 96, H = 44,
			Clips = {
				Walk = { Loop = true, Times = { 0.13, 0.13, 0.13, 0.13 }, Frames = { { 394, 110 }, { 492, 110 }, { 590, 110 }, { 688, 110 } } },
				Windup = { Loop = false, Times = { 0.2, 0.4 }, Frames = { { 786, 110 }, { 884, 110 } } },
				Strike = { Loop = false, Times = { 0.12 }, Frames = { { 2, 164 } } },
				Recover = { Loop = false, Times = { 0.3, 0.5 }, Frames = { { 100, 164 }, { 198, 164 } } },
				Hurt = { Loop = false, Times = { 0.25 }, Frames = { { 296, 164 } } },
				Dead = { Loop = false, Times = { 0.08, 0.1, 0.12, 0.3 }, Frames = { { 394, 164 }, { 492, 164 }, { 590, 164 }, { 688, 164 } } },
			},
		},
		Slash = {
			Sheet = "Characters", W = 70, H = 48,
			Clips = {
				Play = { Loop = false, Times = { 0.05, 0.07, 0.07, 0.07 }, Frames = { { 786, 164 }, { 858, 164 }, { 2, 214 }, { 74, 214 } } },
			},
		},
		Burst = {
			Sheet = "Characters", W = 120, H = 75,
			Clips = {
				Play = { Loop = false, Times = { 0.05, 0.05, 0.06, 0.06 }, Frames = { { 146, 214 }, { 268, 214 }, { 390, 214 }, { 512, 214 } } },
			},
		},
		Thousand = {
			Sheet = "Characters", W = 310, H = 160,
			Clips = {
				Play = { Loop = false, Times = { 0.2, 0.2, 0.2, 0.2, 0.2, 0.2 }, Frames = { { 634, 214 }, { 2, 376 }, { 314, 376 }, { 626, 376 }, { 2, 538 }, { 314, 538 } } },
			},
		},
		Lantern = {
			Sheet = "Characters", W = 17, H = 17,
			Clips = {
				Play = { Loop = true, Times = { 0.08, 0.08 }, Frames = { { 626, 538 }, { 645, 538 } } },
			},
		},
	} :: { [string]: Sprite },

	Images = {
		Castle = { Sheet = "Scenery", X = 2, Y = 2, W = 178, H = 160 },
		Mountain = { Sheet = "Scenery", X = 182, Y = 2, W = 212, H = 130 },
		Tree = { Sheet = "Scenery", X = 396, Y = 2, W = 108, H = 128 },
		Waterfall = { Sheet = "Scenery", X = 2, Y = 164, W = 136, H = 124 },
		Stone = { Sheet = "Scenery", X = 140, Y = 164, W = 64, H = 96 },
		Ground = { Sheet = "Scenery", X = 206, Y = 164, W = 64, H = 80 },
		LanternPost = { Sheet = "Scenery", X = 272, Y = 164, W = 40, H = 68 },
		Moon = { Sheet = "Scenery", X = 314, Y = 164, W = 60, H = 60 },
		Platform = { Sheet = "Scenery", X = 376, Y = 164, W = 132, H = 20 },
	} :: { [string]: Image },
}

return ArtConfig
```

## 2. AssetConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- AssetConfig: image IDs of the two sprite sheets.
-- Upload art/Characters.png and art/Scenery.png in Roblox Studio, then paste the IDs here,
-- for example Characters = "rbxassetid://1234567890".
-- While an entry is "", the game draws coloured placeholder boxes instead.

local AssetConfig: { [string]: string } = {
	Characters = "",
	Scenery = "",
}

return AssetConfig
```

## 3. CombatConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- CombatConfig: combat rules and network limits shared by server and client.

local CombatConfig = {
	MaxEnergy = 100,
	EnergyWhenHurt = 4,
	DamageSpread = 0.05, -- damage changes randomly by up to 5%
	ComboResetTime = 0.9, -- wait longer than this and the combo starts again

	DashInvulnerableTime = 0.2, -- no damage while dashing
	HurtInvulnerableTime = 0.5, -- no damage right after being hit
	KnockbackUp = 240,
	RespawnTime = 3,

	ServerStep = 1 / 30, -- the server simulates combat 30 times per second
	StepsPerSnapshot = 2, -- enemy positions are sent every 2 steps (15 per second)
	MoveSendRate = 20, -- the client sends its position 20 times per second

	-- The network is never perfectly even. An action may arrive this early, but the
	-- early time is added to the next cooldown, so nobody can attack faster.
	CooldownTolerance = 0.1,

	-- RemoteEvent limits: PerSecond = normal rate, Burst = short maximum
	RateLimits = {
		ClientReady = { PerSecond = 0.5, Burst = 2 },
		PlayerMove = { PerSecond = 30, Burst = 40 },
		PlayerAction = { PerSecond = 12, Burst = 20 },
	} :: { [string]: { PerSecond: number, Burst: number } },

	-- Movement check (see MovementGuard). Numbers are units per second.
	Guard = {
		SpeedTolerance = 1.15, -- allows 15% more than the real run speed
		UpSpeed = 450,
		DownSpeed = 1100,
		BankTime = 1, -- unused movement is saved for at most 1 second (covers lag)
		MaxAirTime = 3, -- longer than this in the air = flying
		CorrectionInterval = 0.5,
	},
}

return CombatConfig
```

## 4. EnemyConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- EnemyConfig: enemy stats and behaviour numbers.

export type Enemy = {
	Name: string,
	Sprite: string, -- key in ArtConfig.Sprites
	Color: Color3,
	Width: number,
	Height: number,
	HP: number,
	ATK: number,
	DEF: number,
	PatrolSpeed: number,
	ChaseSpeed: number,
	PatrolDistance: number, -- walks this far from its spawn point
	AggroRange: number, -- starts chasing inside this distance
	AggroHeight: number,
	AttackRange: number, -- gap to the player before it attacks
	StrikeWidth: number, -- attack box in front of the enemy
	WindupTime: number, -- warning before the hit: time to dodge
	StrikeTime: number,
	RecoverTime: number, -- rest after attacking: time to punish
	StaggerTime: number,
	StaggerCooldown: number, -- stops the player from stunning it forever
	Knockback: number,
	RespawnTime: number,
}

local EnemyConfig: { [string]: Enemy } = {
	InkImp = {
		Name = "Ink Imp",
		Sprite = "InkImp",
		Color = Color3.fromRGB(120, 84, 190),
		Width = 44, Height = 48,
		HP = 220, ATK = 34, DEF = 10,
		PatrolSpeed = 60, ChaseSpeed = 150,
		PatrolDistance = 110, AggroRange = 380, AggroHeight = 140,
		AttackRange = 34, StrikeWidth = 66,
		WindupTime = 0.55, StrikeTime = 0.12, RecoverTime = 0.8,
		StaggerTime = 0.25, StaggerCooldown = 1.6,
		Knockback = 300, RespawnTime = 4,
	},
}

return EnemyConfig
```

## 5. GameConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- GameConfig: general settings for the whole game.

local GameConfig = {
	StartMap = "SakuraCastle", -- name of a ModuleScript inside Config/Maps
	StartHero = "Toma", -- key in HeroConfig

	-- The game is designed for a view 540 units tall, then scaled to any screen.
	ViewHeight = 540,
	MaxViewWidth = 1400, -- very wide screens zoom in instead of showing more map

	PhysicsStep = 1 / 60, -- physics always runs 60 times per second
	MaxFrameTime = 0.1, -- after a lag spike, simulate at most this many seconds

	ShowDebug = true, -- small text with FPS and position. Set false before release

	Keys = {
		Left = { Enum.KeyCode.A },
		Right = { Enum.KeyCode.D },
		Jump = { Enum.KeyCode.Space },
		Dash = { Enum.KeyCode.LeftShift, Enum.KeyCode.RightShift },
		-- Attack is the left mouse button (see InputController)
		Skill1 = { Enum.KeyCode.Z },
		Skill2 = { Enum.KeyCode.X },
		Skill3 = { Enum.KeyCode.C },
		Ultimate = { Enum.KeyCode.V },
	} :: { [string]: { Enum.KeyCode } },

	Camera = {
		LookAhead = 90, -- how far the camera looks in front of the player
		LookAheadSpeed = 3,
		FollowSpeedX = 9, -- higher = camera catches up faster
		FollowSpeedY = 7,
		OffsetY = -50, -- negative = show more of the sky
	},
}

return GameConfig
```

## 6. HeroConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- HeroConfig: hero stats. All heroes are original characters.
-- ATK = damage, DEF = damage reduction, SPD = run speed in percent (100 = normal).

export type Hero = {
	Name: string,
	Title: string,
	Role: string,
	Sprite: string, -- key in ArtConfig.Sprites
	HP: number,
	ATK: number,
	DEF: number,
	SPD: number,
	CritChance: number, -- 0.1 = 10%
	CritMultiplier: number,
	Skills: { [string]: string }, -- slot -> key in SkillConfig
}

local HeroConfig: { [string]: Hero } = {
	Toma = {
		Name = "Toma",
		Title = "Lantern Keeper",
		Role = "Fighter",
		Sprite = "Toma",
		HP = 300,
		ATK = 40,
		DEF = 20,
		SPD = 100,
		CritChance = 0.1,
		CritMultiplier = 1.5,
		Skills = {
			Attack = "TomaCombo",
			Skill1 = "EmberCleave",
			Skill2 = "FlyingLantern",
			Skill3 = "WickBurst",
			Ultimate = "ThousandLanterns",
		},
	},
}

return HeroConfig
```

## 7. MovementConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- MovementConfig: all movement numbers. Units are "game pixels" and seconds.
-- Y goes DOWN, so a negative Y speed means moving up.

local MovementConfig = {
	BodyWidth = 36,
	BodyHeight = 60,

	RunSpeed = 320,
	GroundAcceleration = 3200,
	GroundFriction = 3600,
	AirAcceleration = 2200,
	AirFriction = 900,

	Gravity = 2400,
	MaxFallSpeed = 1000,
	JumpSpeed = 860, -- jump height is about 150
	JumpCutMultiplier = 0.45, -- release Space early = shorter jump
	CoyoteTime = 0.09, -- can still jump just after leaving a ledge
	JumpBufferTime = 0.12, -- jump pressed just before landing still counts

	DashSpeed = 900,
	DashTime = 0.16,
	DashCooldown = 0.8,
	MaxAirDashes = 1, -- refills when touching the ground
}

return MovementConfig
```

## 8. SkillConfig

- Lokasi: **ReplicatedStorage > Astraria > Config**
- Jenis: **ModuleScript**

```lua
--!strict
-- SkillConfig: numbers for every attack and skill.
-- Kind "Melee"      : box in front of the hero.
-- Kind "Area"       : box centred on the hero.
-- Kind "Projectile" : a box that flies forward and stops at the first enemy or wall.

export type Skill = {
	Name: string,
	Kind: string,
	Cooldown: number, -- seconds
	Windup: number, -- seconds before the first hit
	Multipliers: { number }, -- damage = ATK x this. More than one = a combo
	Hits: number, -- how many times it hits
	HitInterval: number, -- seconds between hits
	Width: number, -- hitbox size
	Height: number,
	Knockback: number,
	EnergyGain: number, -- energy for each hit that lands
	EnergyCost: number,
	Speed: number?, -- projectile only
	Range: number?, -- projectile only
	Color: Color3, -- placeholder effect colour
	Clips: { string }, -- hero animations, used in turn
	Effect: string?, -- key in ArtConfig.Sprites
	EffectOnce: boolean?, -- play the effect once instead of on every hit
	EffectY: number?, -- moves the effect up (negative) or down
}

local SkillConfig: { [string]: Skill } = {
	TomaCombo = {
		Name = "Lantern Combo", Kind = "Melee",
		Cooldown = 0.34, Windup = 0.05, Multipliers = { 1, 1, 1.5 },
		Hits = 1, HitInterval = 0, Width = 84, Height = 70,
		Knockback = 120, EnergyGain = 5, EnergyCost = 0,
		Color = Color3.fromRGB(255, 226, 160),
		Clips = { "AttackA", "AttackB" }, -- the swing is part of the hero picture
	},
	EmberCleave = {
		Name = "Ember Cleave", Kind = "Melee",
		Cooldown = 4, Windup = 0.12, Multipliers = { 2.2 },
		Hits = 1, HitInterval = 0, Width = 140, Height = 96,
		Knockback = 360, EnergyGain = 10, EnergyCost = 0,
		Color = Color3.fromRGB(255, 140, 70),
		Clips = { "AttackA" }, Effect = "Slash",
	},
	FlyingLantern = {
		Name = "Flying Lantern", Kind = "Projectile",
		Cooldown = 6, Windup = 0, Multipliers = { 1.8 },
		Hits = 1, HitInterval = 0, Width = 34, Height = 34,
		Knockback = 200, EnergyGain = 10, EnergyCost = 0,
		Speed = 620, Range = 560,
		Color = Color3.fromRGB(255, 196, 96),
		Clips = { "AttackB" }, Effect = "Lantern",
	},
	WickBurst = {
		Name = "Wick Burst", Kind = "Area",
		Cooldown = 9, Windup = 0.15, Multipliers = { 0.9 },
		Hits = 3, HitInterval = 0.18, Width = 240, Height = 150,
		Knockback = 90, EnergyGain = 5, EnergyCost = 0,
		Color = Color3.fromRGB(255, 110, 90),
		Clips = { "Cast" }, Effect = "Burst",
	},
	ThousandLanterns = {
		Name = "Thousand Lanterns", Kind = "Area",
		Cooldown = 1, Windup = 0.3, Multipliers = { 1.1 },
		Hits = 6, HitInterval = 0.15, Width = 620, Height = 320,
		Knockback = 60, EnergyGain = 0, EnergyCost = 100,
		Color = Color3.fromRGB(255, 214, 120),
		Clips = { "Cast" }, Effect = "Thousand", EffectOnce = true, EffectY = -124,
	},
}

return SkillConfig
```

## 9. SakuraCastle

- Lokasi: **ReplicatedStorage > Astraria > Config > Maps**
- Jenis: **ModuleScript**

```lua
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
	Art: string?, -- key in ArtConfig.Images
	ArtMode: string?, -- see Sprite.Draw
	Fallback: { Box }?, -- placeholder boxes used while the picture is not uploaded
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
		Kind = "Solid", Art = "Ground", ArtMode = "Tile",
		X = x, Y = GROUND_Y, W = width, H = MAP_HEIGHT - GROUND_Y,
		Color = rgb(62, 74, 104), Color2 = rgb(24, 28, 52),
	})
end

local function block(x: number, width: number, height: number)
	table.insert(solids, {
		Kind = "Solid", Art = "Stone", ArtMode = "Crop",
		X = x, Y = GROUND_Y - height, W = width, H = height,
		Color = rgb(92, 102, 134), Color2 = rgb(58, 66, 98),
	})
end

local function platform(x: number, heightAboveGround: number, width: number)
	table.insert(solids, {
		Kind = "OneWay", Art = "Platform", ArtMode = "Ends",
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
-- Adds a picture with its bottom centre at (x, groundY).
-- drawFallback adds the placeholder boxes used until the picture is uploaded.
local function picture(
	boxes: { Box }, art: string, x: number, groundY: number, width: number, height: number, drawFallback: ({ Box }) -> ()
)
	local fallback: { Box } = {}
	drawFallback(fallback)
	table.insert(boxes, {
		X = x - width / 2, Y = groundY - height, W = width, H = height,
		Color = rgb(255, 255, 255), Art = art, Fallback = fallback,
	})
end

local function lantern(boxes: { Box }, x: number, groundY: number)
	-- soft glow behind the lantern
	table.insert(boxes, { X = x - 46, Y = groundY - 134, W = 92, H = 92, Round = true, Color = rgb(255, 170, 80), Transparency = 0.86 })
	picture(boxes, "LanternPost", x, groundY, 80, 136, function(list)
		table.insert(list, { X = x - 3, Y = groundY - 96, W = 6, H = 96, Color = rgb(44, 32, 48) })
		table.insert(list, { X = x - 13, Y = groundY - 112, W = 26, H = 36, Color = rgb(255, 204, 112), Color2 = rgb(236, 104, 62) })
	end)
end

local function sakuraTree(boxes: { Box }, x: number, groundY: number)
	picture(boxes, "Tree", x, groundY, 216, 256, function(list)
		table.insert(list, { X = x - 9, Y = groundY - 130, W = 18, H = 130, Color = rgb(74, 48, 62) })
		table.insert(list, { X = x - 100, Y = groundY - 200, W = 120, H = 100, Round = true, Color = rgb(196, 104, 150) })
		table.insert(list, { X = x - 20, Y = groundY - 206, W = 125, H = 100, Round = true, Color = rgb(214, 122, 166) })
		table.insert(list, { X = x - 60, Y = groundY - 250, W = 125, H = 105, Round = true, Color = rgb(238, 156, 192) })
	end)
end

local function castle(boxes: { Box }, x: number, groundY: number)
	local wall, roof, window = rgb(112, 112, 156), rgb(46, 44, 86), rgb(255, 206, 120)
	picture(boxes, "Castle", x, groundY, 356, 320, function(list)
		table.insert(list, { X = x - 170, Y = groundY - 60, W = 340, H = 60, Color = rgb(70, 72, 112) })
		-- three floors, each one smaller than the floor below
		for floor = 0, 2 do
			local width = 250 - floor * 62
			local bottom = groundY - 60 - floor * 74
			table.insert(list, { X = x - width / 2, Y = bottom - 58, W = width, H = 58, Color = wall })
			for offset = -1, 1 do
				table.insert(list, { X = x + offset * width * 0.3 - 6, Y = bottom - 40, W = 12, H = 20, Color = window })
			end
			table.insert(list, { X = x - width / 2 - 24, Y = bottom - 72, W = width + 48, H = 16, Color = roof })
			table.insert(list, { X = x - width / 2 + 4, Y = bottom - 82, W = width - 8, H = 12, Color = roof })
		end
	end)
end

-- Layer 1: moon and stars
local sky: { Box } = {
	{ X = 830, Y = 30, W = 190, H = 190, Round = true, Color = rgb(190, 205, 255), Transparency = 0.86 },
	{ X = 865, Y = 65, W = 120, H = 120, Round = true, Color = rgb(250, 244, 214), Art = "Moon" },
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
	local x = -120 + index * 290
	picture(mountains, "Mountain", x + 212, 420 - height + 260, 424, 260, function(list)
		table.insert(list, {
			X = x, Y = 420 - height, W = 420, H = height * 2, Round = true,
			Color = rgb(44, 48, 98), Color2 = rgb(28, 30, 68),
		})
	end)
end

-- Layer 3: castle and waterfall
local far: { Box } = {
	{ X = 0, Y = 395, W = 3000, H = 145, Color = rgb(30, 32, 66), Color2 = rgb(20, 22, 48) },
}
picture(far, "Waterfall", 1140, 398, 272, 248, function(list)
	table.insert(list, { X = 1004, Y = 150, W = 272, H = 248, Color = rgb(38, 42, 80), Color2 = rgb(26, 30, 62) })
	table.insert(list, { X = 1096, Y = 150, W = 88, H = 248, Color = rgb(196, 228, 255), Color2 = rgb(96, 150, 220) })
end)
castle(far, 560, 396)
castle(far, 1960, 396)

-- Layer 4: trees behind the path
local near: { Box } = {}
for index = 0, 7 do
	sakuraTree(near, 140 + index * 520, if index % 2 == 0 then 430 else 450)
end

-- World scenery: moves together with the player (Parallax 1)
local scenery: { Box } = {}
for _, x in { 260, 760, 1420, 1760, 2300, 2760, 3040, 3400, 4020, 4560 } do
	lantern(scenery, x, GROUND_Y)
end
sakuraTree(scenery, 420, GROUND_Y)
sakuraTree(scenery, 2880, GROUND_Y)
sakuraTree(scenery, 4660, GROUND_Y)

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
```

## 10. Collision

- Lokasi: **ReplicatedStorage > Astraria > Shared**
- Jenis: **ModuleScript**

```lua
--!strict
-- Collision: AABB (axis-aligned box) collision helpers. No Roblox objects used here.

export type Solid = { X: number, Y: number, W: number, H: number, Kind: string }

local Collision = {}

function Collision.Overlaps(
	ax: number, ay: number, aw: number, ah: number,
	bx: number, by: number, bw: number, bh: number
): boolean
	return ax < bx + bw and ax + aw > bx and ay < by + bh and ay + ah > by
end

-- Moves a box sideways. Returns the new X and whether it hit a wall.
function Collision.MoveX(
	x: number, y: number, w: number, h: number, deltaX: number, solids: { Solid }
): (number, boolean)
	local newX = x + deltaX
	local hit = false
	for _, solid in solids do
		if solid.Kind == "Solid"
			and Collision.Overlaps(newX, y, w, h, solid.X, solid.Y, solid.W, solid.H)
		then
			if deltaX > 0 then
				newX = solid.X - w
				hit = true
			elseif deltaX < 0 then
				newX = solid.X + solid.W
				hit = true
			end
		end
	end
	return newX, hit
end

-- Moves a box up or down. Returns the new Y, whether it landed, and whether it hit a ceiling.
function Collision.MoveY(
	x: number, y: number, w: number, h: number, deltaY: number, solids: { Solid }
): (number, boolean, boolean)
	local newY = y + deltaY
	local landed, hitCeiling = false, false
	for _, solid in solids do
		if Collision.Overlaps(x, newY, w, h, solid.X, solid.Y, solid.W, solid.H) then
			if solid.Kind == "Solid" then
				if deltaY > 0 then
					newY = solid.Y - h
					landed = true
				elseif deltaY < 0 then
					newY = solid.Y + solid.H
					hitCeiling = true
				end
			elseif deltaY > 0 and y + h <= solid.Y + 0.01 then
				-- OneWay: only lands if the feet were above the platform before moving
				newY = solid.Y - h
				landed = true
			end
		end
	end
	return newY, landed, hitCeiling
end

return Collision
```

## 11. CombatMath

- Lokasi: **ReplicatedStorage > Astraria > Shared**
- Jenis: **ModuleScript**

```lua
--!strict
-- CombatMath: damage formula and hitboxes. Only maths, no Roblox objects.

local CombatConfig = require(script.Parent.Parent.Config.CombatConfig)

local CombatMath = {}

-- spread is a random number from -1 to 1.
-- DEF 100 halves the damage. DEF can never block everything.
function CombatMath.GetDamage(attack: number, multiplier: number, defense: number, spread: number): number
	local damage = attack * multiplier * 100 / (100 + defense)
	damage *= 1 + spread * CombatConfig.DamageSpread
	return math.max(1, math.floor(damage + 0.5))
end

-- Returns the hitbox (x, y, w, h) of a skill used by a body at (x, y).
function CombatMath.GetHitbox(
	skill: { Kind: string, Width: number, Height: number },
	x: number, y: number, w: number, h: number, facing: number
): (number, number, number, number)
	local boxY = y + h / 2 - skill.Height / 2
	if skill.Kind == "Area" then
		return x + w / 2 - skill.Width / 2, boxY, skill.Width, skill.Height
	end
	-- Melee and Projectile start in the middle of the body, so close enemies are hit too
	local middle = x + w / 2
	return if facing > 0 then middle else middle - skill.Width, boxY, skill.Width, skill.Height
end

return CombatMath
```

## 12. PlayerBody

- Lokasi: **ReplicatedStorage > Astraria > Shared**
- Jenis: **ModuleScript**

```lua
--!strict
-- PlayerBody: 2D movement physics (run, jump, dash). It only does maths and draws nothing.

local Config = script.Parent.Parent.Config
local MovementConfig = require(Config.MovementConfig)
local Collision = require(script.Parent.Collision)

export type MoveInput = {
	Move: number, -- -1 left, 0 stop, 1 right
	JumpPressed: boolean, -- true only on the step when jump was pressed
	JumpHeld: boolean,
	DashPressed: boolean,
}

export type MapInfo = {
	Width: number,
	KillY: number,
	Checkpoints: { { X: number, Y: number } },
	Solids: { Collision.Solid },
}

local PlayerBody = {}
PlayerBody.__index = PlayerBody

local function approach(value: number, target: number, amount: number): number
	if value < target then
		return math.min(value + amount, target)
	end
	return math.max(value - amount, target)
end

function PlayerBody.new(map: MapInfo)
	local self = setmetatable({
		Map = map,
		X = 0, Y = 0, -- top left corner of the hitbox
		PreviousX = 0, PreviousY = 0, -- used to draw smoothly between physics steps
		W = MovementConfig.BodyWidth,
		H = MovementConfig.BodyHeight,
		RunSpeed = MovementConfig.RunSpeed, -- the hero's SPD changes this
		VelocityX = 0,
		VelocityY = 0,
		Facing = 1,
		Grounded = false,
		State = "Idle",
		Respawns = 0,

		CoyoteTimer = 0,
		JumpBufferTimer = 0,
		JumpCanBeCut = false,
		DashTimer = 0,
		DashCooldownTimer = 0,
		DashDirection = 1,
		DashCount = 0, -- goes up by 1 on every dash
		AirDashesLeft = MovementConfig.MaxAirDashes,
	}, PlayerBody)
	self:PlaceAt(map.Checkpoints[1])
	return self
end

export type PlayerBody = typeof(PlayerBody.new(({} :: any) :: MapInfo))

-- Puts the feet on a point and stops all movement.
function PlayerBody.PlaceAt(self: PlayerBody, point: { X: number, Y: number })
	self.X = point.X - self.W / 2
	self.Y = point.Y - self.H
	self.PreviousX, self.PreviousY = self.X, self.Y
	self.VelocityX, self.VelocityY = 0, 0
	self.DashTimer = 0
	self.JumpBufferTimer = 0
	self.JumpCanBeCut = false
end

-- The last checkpoint on the left of x. The server uses this too.
function PlayerBody.FindCheckpoint(map: MapInfo, x: number): { X: number, Y: number }
	local best = map.Checkpoints[1]
	for _, point in map.Checkpoints do
		if point.X <= x and point.X > best.X then
			best = point
		end
	end
	return best
end

function PlayerBody.Respawn(self: PlayerBody)
	self:PlaceAt(PlayerBody.FindCheckpoint(self.Map, self.X))
	self.Respawns += 1
end

-- Pushes the body, for example after an enemy hit.
function PlayerBody.Knockback(self: PlayerBody, velocityX: number, velocityY: number)
	self.DashTimer = 0
	self.JumpCanBeCut = false
	self.VelocityX = velocityX
	self.VelocityY = velocityY
end

local function updateTimers(self: PlayerBody, dt: number, input: MoveInput)
	self.CoyoteTimer = math.max(0, self.CoyoteTimer - dt)
	self.JumpBufferTimer = math.max(0, self.JumpBufferTimer - dt)
	self.DashCooldownTimer = math.max(0, self.DashCooldownTimer - dt)
	self.DashTimer = math.max(0, self.DashTimer - dt)
	if input.JumpPressed then
		self.JumpBufferTimer = MovementConfig.JumpBufferTime
	end
end

local function tryStartDash(self: PlayerBody, input: MoveInput)
	if not input.DashPressed or self.DashCooldownTimer > 0 then
		return
	end
	if not self.Grounded then
		if self.AirDashesLeft <= 0 then
			return
		end
		self.AirDashesLeft -= 1
	end
	self.DashTimer = MovementConfig.DashTime
	self.DashCooldownTimer = MovementConfig.DashCooldown
	self.DashDirection = self.Facing
	self.DashCount += 1
	self.JumpCanBeCut = false
end

local function run(self: PlayerBody, dt: number, move: number)
	local rate
	if move ~= 0 then
		rate = if self.Grounded then MovementConfig.GroundAcceleration else MovementConfig.AirAcceleration
	else
		rate = if self.Grounded then MovementConfig.GroundFriction else MovementConfig.AirFriction
	end
	if math.abs(self.VelocityX) > self.RunSpeed then
		-- a dash just ended: go back to normal speed at once
		self.VelocityX = math.sign(self.VelocityX) * self.RunSpeed
	end
	self.VelocityX = approach(self.VelocityX, move * self.RunSpeed, rate * dt)
end

local function jumpAndFall(self: PlayerBody, dt: number, input: MoveInput)
	if self.JumpBufferTimer > 0 and self.CoyoteTimer > 0 then
		self.VelocityY = -MovementConfig.JumpSpeed
		self.JumpBufferTimer = 0
		self.CoyoteTimer = 0
		self.JumpCanBeCut = true
	end
	if self.JumpCanBeCut and self.VelocityY < 0 and not input.JumpHeld then
		self.VelocityY *= MovementConfig.JumpCutMultiplier
		self.JumpCanBeCut = false
	end
	self.VelocityY = math.min(self.VelocityY + MovementConfig.Gravity * dt, MovementConfig.MaxFallSpeed)
end

local function moveAndCollide(self: PlayerBody, dt: number, dashing: boolean)
	-- Sideways first, then up/down
	local solids = self.Map.Solids
	local newX, hitWall = Collision.MoveX(self.X, self.Y, self.W, self.H, self.VelocityX * dt, solids)
	self.X = math.clamp(newX, 0, self.Map.Width - self.W)
	if hitWall then
		self.VelocityX = 0
		self.DashTimer = 0
	end

	-- While dashing on the ground, VelocityY is 0, so test 1 unit down to stay grounded
	local deltaY = if dashing and self.Grounded then 1 else self.VelocityY * dt
	local newY, landed, hitCeiling = Collision.MoveY(self.X, self.Y, self.W, self.H, deltaY, solids)
	if not dashing or landed then
		self.Y = newY
	end
	self.Grounded = landed
	if landed then
		self.VelocityY = 0
		self.CoyoteTimer = MovementConfig.CoyoteTime
		self.AirDashesLeft = MovementConfig.MaxAirDashes
		self.JumpCanBeCut = false
	elseif hitCeiling then
		self.VelocityY = 0
	end
end

-- State name: used by animations later
local function getState(self: PlayerBody): string
	if self.DashTimer > 0 then
		return "Dash"
	elseif not self.Grounded then
		return if self.VelocityY < 0 then "Jump" else "Fall"
	end
	return if math.abs(self.VelocityX) > 10 then "Run" else "Idle"
end

function PlayerBody.Step(self: PlayerBody, dt: number, input: MoveInput)
	self.PreviousX, self.PreviousY = self.X, self.Y
	updateTimers(self, dt, input)
	if input.Move ~= 0 and self.DashTimer == 0 then
		self.Facing = if input.Move > 0 then 1 else -1
	end
	tryStartDash(self, input)

	local dashing = self.DashTimer > 0
	if dashing then
		self.VelocityX = self.DashDirection * MovementConfig.DashSpeed
		self.VelocityY = 0
	else
		run(self, dt, input.Move)
		jumpAndFall(self, dt, input)
	end
	moveAndCollide(self, dt, dashing)

	if self.Y > self.Map.KillY then
		self:Respawn()
	end
	self.State = getState(self)
end

return PlayerBody
```

## 13. ServerMain

- Lokasi: **ServerScriptService > Astraria**
- Jenis: **Script**

```lua
--!strict
-- ServerMain: starts the server side.
-- It turns off the normal 3D character and starts the services.

local Players = game:GetService("Players")

local CombatService = require(script.Parent.Services.CombatService)

Players.CharacterAutoLoads = false

local function onPlayerAdded(player: Player)
	player.DevEnableMouseLock = false -- Shift is our dash key, not Shift Lock
	-- Safety net: remove a 3D character that spawned before this script ran
	if player.Character then
		player.Character:Destroy()
		player.Character = nil
	end
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

CombatService.Start()
```

## 14. CombatSession

- Lokasi: **ServerScriptService > Astraria > Combat**
- Jenis: **ModuleScript**

```lua
--!strict
-- CombatSession: the real fight of one player. It decides hits, damage, HP, energy,
-- cooldowns and deaths. The client only asks for actions and shows the result.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local CombatConfig = require(Astraria.Config.CombatConfig)
local HeroConfig = require(Astraria.Config.HeroConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local SkillConfig = require(Astraria.Config.SkillConfig)
local Collision = require(Astraria.Shared.Collision)
local CombatMath = require(Astraria.Shared.CombatMath)
local PlayerBody = require(Astraria.Shared.PlayerBody)
local EnemyBrain = require(script.Parent.EnemyBrain)
local MovementGuard = require(script.Parent.MovementGuard)

type PendingHit = { Time: number, Skill: SkillConfig.Skill, Multiplier: number, Facing: number }
type Projectile = {
	Id: number, Skill: SkillConfig.Skill, Multiplier: number,
	X: number, Y: number, Facing: number, Travelled: number,
}

local CombatSession = {}
CombatSession.__index = CombatSession

function CombatSession.new(map: any, heroKey: string, random: Random)
	local hero = HeroConfig[heroKey]
	local start = map.Checkpoints[1]
	local runSpeed = MovementConfig.RunSpeed * hero.SPD / 100
	local x = start.X - MovementConfig.BodyWidth / 2
	local y = start.Y - MovementConfig.BodyHeight

	local self = setmetatable({
		Map = map,
		Hero = hero,
		Random = random,
		Time = 0,
		Guard = MovementGuard.new(map, x, y, runSpeed),
		Facing = 1,
		LastOrder = 0,
		LastCorrection = -math.huge,

		HP = hero.HP,
		Energy = 0,
		Alive = true,
		RespawnAt = 0,
		InvulnerableUntil = 0,
		ReadyAt = {} :: { [string]: number },
		ComboIndex = 0,
		LastAttackTime = -math.huge,

		Enemies = {} :: { EnemyBrain.EnemyBrain },
		PendingHits = {} :: { PendingHit },
		Projectiles = {} :: { Projectile },
		Events = {} :: { any },
	}, CombatSession)

	local enemyList = {}
	for id, spawn in map.EnemySpawns do
		self.Enemies[id] = EnemyBrain.new(id, spawn.Enemy, spawn.X, spawn.Y, map)
		enemyList[id] = spawn.Enemy
	end
	self:Emit({ Type = "Start", Hero = heroKey, Enemies = enemyList })
	self:EmitVitals()
	return self
end

export type CombatSession = typeof(CombatSession.new(nil :: any, "", nil :: any))

-------------------------------------------------------------------------------
-- Messages to the client
-------------------------------------------------------------------------------
function CombatSession.Emit(self: CombatSession, event: any)
	table.insert(self.Events, event)
end

function CombatSession.EmitVitals(self: CombatSession)
	self:Emit({ Type = "Vitals", HP = self.HP, MaxHP = self.Hero.HP, Energy = self.Energy })
end

function CombatSession.TakeEvents(self: CombatSession): { any }
	local events = self.Events
	self.Events = {}
	return events
end

-- Small lists instead of named fields keep the message light: x, y, facing, state, HP
function CombatSession.GetSnapshot(self: CombatSession): { any }
	local snapshot = {}
	for id, enemy in self.Enemies do
		snapshot[id] = { math.round(enemy.X), math.round(enemy.Y), enemy.Facing, enemy.State, enemy.HP }
	end
	return snapshot
end

-------------------------------------------------------------------------------
-- Requests from the client
-------------------------------------------------------------------------------
function CombatSession.Move(self: CombatSession, order: number, x: number, y: number, facing: number)
	if order <= self.LastOrder or not self.Alive then
		return
	end
	self.LastOrder = order
	self.Facing = facing
	if self.Guard:TryMove(x, y) then
		return
	end
	-- Impossible move: send the player back to the last safe place
	if self.Time - self.LastCorrection >= CombatConfig.Guard.CorrectionInterval then
		self.LastCorrection = self.Time
		self.Guard:GoToSafePlace()
		self:Emit({ Type = "Correct", X = self.Guard.X, Y = self.Guard.Y })
	end
end

-- Starts the cooldown and returns true if the slot is ready.
local function useCooldown(self: CombatSession, slot: string, cooldown: number): boolean
	local readyAt = self.ReadyAt[slot] or 0
	if self.Time < readyAt - CombatConfig.CooldownTolerance then
		return false
	end
	self.ReadyAt[slot] = math.max(self.Time, readyAt) + cooldown
	return true
end

local function nextMultiplier(self: CombatSession, slot: string, skill: SkillConfig.Skill): number
	if #skill.Multipliers == 1 then
		return skill.Multipliers[1]
	end
	if self.Time - self.LastAttackTime > CombatConfig.ComboResetTime then
		self.ComboIndex = 0
	end
	self.LastAttackTime = self.Time
	self.ComboIndex = self.ComboIndex % #skill.Multipliers + 1
	return skill.Multipliers[self.ComboIndex]
end

function CombatSession.Action(self: CombatSession, slot: string, castId: number)
	if not self.Alive then
		return
	end
	if slot == "Dash" then
		if useCooldown(self, "Dash", MovementConfig.DashCooldown) then
			self.InvulnerableUntil = math.max(self.InvulnerableUntil, self.Time + CombatConfig.DashInvulnerableTime)
			self.Guard:Allow(MovementConfig.DashSpeed * MovementConfig.DashTime)
		end
		return
	end

	local skill = SkillConfig[self.Hero.Skills[slot]]
	if self.Energy < skill.EnergyCost or not useCooldown(self, slot, skill.Cooldown) then
		local remaining = math.max(0, (self.ReadyAt[slot] or 0) - self.Time)
		self:Emit({ Type = "Rejected", Slot = slot, Remaining = remaining, CastId = castId })
		return
	end
	if skill.EnergyCost > 0 then
		self.Energy -= skill.EnergyCost
		self:EmitVitals()
	end

	local multiplier = nextMultiplier(self, slot, skill)
	if skill.Kind == "Projectile" then
		local x, y = CombatMath.GetHitbox(skill, self.Guard.X, self.Guard.Y, self.Guard.W, self.Guard.H, self.Facing)
		table.insert(self.Projectiles, {
			Id = castId, Skill = skill, Multiplier = multiplier,
			X = x, Y = y, Facing = self.Facing, Travelled = 0,
		})
	else
		for hit = 1, skill.Hits do
			table.insert(self.PendingHits, {
				Time = self.Time + skill.Windup + (hit - 1) * skill.HitInterval,
				Skill = skill, Multiplier = multiplier, Facing = self.Facing,
			})
		end
	end
end

-------------------------------------------------------------------------------
-- Damage
-------------------------------------------------------------------------------
local function damageEnemy(
	self: CombatSession, enemy: EnemyBrain.EnemyBrain, skill: SkillConfig.Skill, multiplier: number, pushDirection: number
)
	local hero = self.Hero
	local critical = self.Random:NextNumber() < hero.CritChance
	if critical then
		multiplier *= hero.CritMultiplier
	end
	local damage = CombatMath.GetDamage(hero.ATK, multiplier, enemy.Stats.DEF, self.Random:NextNumber(-1, 1))
	local died = enemy:TakeDamage(damage, pushDirection * skill.Knockback)
	self.Energy = math.min(CombatConfig.MaxEnergy, self.Energy + skill.EnergyGain)
	self:Emit({ Type = "EnemyHit", Id = enemy.Id, Damage = damage, Critical = critical, HP = enemy.HP, Died = died })
end

-- Hits every living enemy inside the box. Returns how many were hit.
local function hitEnemies(
	self: CombatSession, skill: SkillConfig.Skill, multiplier: number, facing: number,
	x: number, y: number, w: number, h: number, maxTargets: number
): number
	local count = 0
	for _, enemy in self.Enemies do
		if count < maxTargets and enemy.State ~= "Dead"
			and Collision.Overlaps(x, y, w, h, enemy.X, enemy.Y, enemy.W, enemy.H)
		then
			count += 1
			local direction = facing
			if skill.Kind == "Area" then
				direction = if enemy.X + enemy.W / 2 >= x + w / 2 then 1 else -1
			end
			damageEnemy(self, enemy, skill, multiplier, direction)
		end
	end
	if count > 0 then
		self:EmitVitals()
	end
	return count
end

local function damagePlayer(self: CombatSession, enemy: EnemyBrain.EnemyBrain)
	local damage = CombatMath.GetDamage(enemy.Stats.ATK, 1, self.Hero.DEF, self.Random:NextNumber(-1, 1))
	self.HP = math.max(0, self.HP - damage)
	self.Energy = math.min(CombatConfig.MaxEnergy, self.Energy + CombatConfig.EnergyWhenHurt)
	self.InvulnerableUntil = self.Time + CombatConfig.HurtInvulnerableTime
	self.Guard:Allow(enemy.Stats.Knockback / 2)
	self:Emit({ Type = "PlayerHit", Damage = damage, PushX = enemy.Facing * enemy.Stats.Knockback })
	self:EmitVitals()

	if self.HP == 0 then
		self.Alive = false
		self.RespawnAt = self.Time + CombatConfig.RespawnTime
		table.clear(self.PendingHits)
		self:Emit({ Type = "PlayerDied", RespawnTime = CombatConfig.RespawnTime })
	end
end

-------------------------------------------------------------------------------
-- One simulation step
-------------------------------------------------------------------------------
local function stepPendingHits(self: CombatSession)
	for index = #self.PendingHits, 1, -1 do
		local hit = self.PendingHits[index]
		if self.Time >= hit.Time then
			table.remove(self.PendingHits, index)
			local guard = self.Guard
			local x, y, w, h = CombatMath.GetHitbox(hit.Skill, guard.X, guard.Y, guard.W, guard.H, hit.Facing)
			hitEnemies(self, hit.Skill, hit.Multiplier, hit.Facing, x, y, w, h, math.huge)
		end
	end
end

local function stepProjectiles(self: CombatSession, dt: number)
	for index = #self.Projectiles, 1, -1 do
		local shot = self.Projectiles[index]
		local skill = shot.Skill
		local distance = (skill.Speed or 0) * dt
		-- Test the whole path of this step, so fast shots never skip an enemy
		local pathX = if shot.Facing > 0 then shot.X else shot.X - distance
		local pathW = skill.Width + distance
		local finished = hitEnemies(self, skill, shot.Multiplier, shot.Facing, pathX, shot.Y, pathW, skill.Height, 1) > 0
		shot.X += shot.Facing * distance
		shot.Travelled += distance
		for _, solid in self.Map.Solids do
			if solid.Kind == "Solid"
				and Collision.Overlaps(shot.X, shot.Y, skill.Width, skill.Height, solid.X, solid.Y, solid.W, solid.H)
			then
				finished = true
			end
		end
		if finished or shot.Travelled >= (skill.Range or 0) then
			table.remove(self.Projectiles, index)
			self:Emit({ Type = "ProjectileEnd", CastId = shot.Id })
		end
	end
end

local function stepEnemies(self: CombatSession, dt: number)
	local guard = self.Guard
	for _, enemy in self.Enemies do
		if enemy.State == "Dead" and enemy.StateTime >= enemy.Stats.RespawnTime then
			enemy:Respawn()
		end
		local target = { X = guard.X, Y = guard.Y, W = guard.W, H = guard.H, Alive = self.Alive }
		if enemy:Step(dt, target) and self.Alive and self.Time >= self.InvulnerableUntil then
			local x, y, w, h = enemy:GetStrikeBox()
			if Collision.Overlaps(x, y, w, h, guard.X, guard.Y, guard.W, guard.H) then
				damagePlayer(self, enemy)
			end
		end
	end
end

function CombatSession.Step(self: CombatSession, dt: number)
	self.Time += dt
	self.Guard:Step(dt)
	stepPendingHits(self)
	stepProjectiles(self, dt)
	stepEnemies(self, dt)

	if not self.Alive and self.Time >= self.RespawnAt then
		local point = PlayerBody.FindCheckpoint(self.Map, self.Guard.X)
		self.Alive = true
		self.HP = self.Hero.HP
		self.InvulnerableUntil = self.Time + 1
		self.LastCorrection = self.Time -- old packets may still arrive; ignore them quietly
		self.Guard:Reset(point.X - self.Guard.W / 2, point.Y - self.Guard.H)
		self:Emit({ Type = "PlayerRespawned", X = self.Guard.X, Y = self.Guard.Y })
		self:EmitVitals()
	end
end

return CombatSession
```

## 15. EnemyBrain

- Lokasi: **ServerScriptService > Astraria > Combat**
- Jenis: **ModuleScript**

```lua
--!strict
-- EnemyBrain: enemy movement and decisions. Runs only on the server.
--
--   Patrol  -> sees the player -> Chase
--   Chase   -> close enough    -> Windup (warning) -> Strike (hit) -> Recover -> Chase
--   Stagger : short stun after a hit      Dead : waits, then comes back

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local EnemyConfig = require(Astraria.Config.EnemyConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local Collision = require(Astraria.Shared.Collision)

local PATROL_PAUSE_DISTANCE = 4
local LEDGE_PROBE = 6
local PUSH_FRICTION = 1400

-- Which states may follow each state. Anything else is a bug and stops with an error.
local TRANSITIONS: { [string]: { [string]: boolean } } = {
	Patrol = { Chase = true, Stagger = true, Dead = true },
	Chase = { Patrol = true, Windup = true, Stagger = true, Dead = true },
	Windup = { Strike = true, Stagger = true, Dead = true },
	Strike = { Recover = true, Dead = true },
	Recover = { Chase = true, Stagger = true, Dead = true },
	Stagger = { Chase = true, Dead = true },
	Dead = { Patrol = true },
}

export type Target = { X: number, Y: number, W: number, H: number, Alive: boolean }

local EnemyBrain = {}
EnemyBrain.__index = EnemyBrain

function EnemyBrain.new(id: number, enemyKey: string, spawnX: number, spawnY: number, map: any)
	local stats = EnemyConfig[enemyKey]
	return setmetatable({
		Id = id,
		Key = enemyKey,
		Stats = stats,
		Map = map,
		SpawnX = spawnX - stats.Width / 2,
		SpawnY = spawnY - stats.Height,
		X = spawnX - stats.Width / 2,
		Y = spawnY - stats.Height,
		W = stats.Width,
		H = stats.Height,
		HP = stats.HP,
		Facing = -1,
		VelocityY = 0,
		PushX = 0, -- knockback speed
		State = "Patrol",
		StateTime = 0,
		StaggerCooldown = 0,
	}, EnemyBrain)
end

export type EnemyBrain = typeof(EnemyBrain.new(0, "", 0, 0, nil :: any))

function EnemyBrain.SetState(self: EnemyBrain, state: string)
	assert(TRANSITIONS[self.State][state], `Enemy cannot go from {self.State} to {state}`)
	self.State = state
	self.StateTime = 0
end

-- The area hit by Strike.
function EnemyBrain.GetStrikeBox(self: EnemyBrain): (number, number, number, number)
	local width = self.Stats.StrikeWidth
	local x = if self.Facing > 0 then self.X + self.W else self.X - width
	return x, self.Y - 10, width, self.H + 10
end

-- Returns true if this damage killed the enemy.
function EnemyBrain.TakeDamage(self: EnemyBrain, damage: number, pushX: number): boolean
	if self.State == "Dead" then
		return false
	end
	self.HP = math.max(0, self.HP - damage)
	if self.HP == 0 then
		self:SetState("Dead")
		return true
	end
	self.PushX = pushX
	if self.StaggerCooldown == 0 and TRANSITIONS[self.State].Stagger then
		self.StaggerCooldown = self.Stats.StaggerCooldown
		self:SetState("Stagger")
	end
	return false
end

local function hasGroundAt(self: EnemyBrain, x: number): boolean
	for _, solid in self.Map.Solids do
		if Collision.Overlaps(x, self.Y + self.H, 1, LEDGE_PROBE, solid.X, solid.Y, solid.W, solid.H) then
			return true
		end
	end
	return false
end

-- Moves sideways but never walks off a ledge. Returns false if it could not move.
local function walk(self: EnemyBrain, deltaX: number): boolean
	if deltaX == 0 then
		return true
	end
	local frontEdge = if deltaX > 0 then self.X + self.W + deltaX else self.X + deltaX
	if not hasGroundAt(self, frontEdge) then
		return false
	end
	local newX, hitWall = Collision.MoveX(self.X, self.Y, self.W, self.H, deltaX, self.Map.Solids)
	self.X = math.clamp(newX, 0, self.Map.Width - self.W)
	return not hitWall
end

local function seesTarget(self: EnemyBrain, target: Target): boolean
	local distanceX = math.abs((target.X + target.W / 2) - (self.X + self.W / 2))
	local distanceY = math.abs((target.Y + target.H) - (self.Y + self.H))
	return target.Alive and distanceX < self.Stats.AggroRange and distanceY < self.Stats.AggroHeight
end

local function patrol(self: EnemyBrain, dt: number, target: Target)
	if seesTarget(self, target) then
		self:SetState("Chase")
		return
	end
	local offset = self.X - self.SpawnX
	if math.abs(offset) > self.Stats.PatrolDistance then
		self.Facing = if offset > 0 then -1 else 1
	end
	if not walk(self, self.Facing * self.Stats.PatrolSpeed * dt) then
		self.Facing = -self.Facing
	end
end

local function chase(self: EnemyBrain, dt: number, target: Target)
	if not seesTarget(self, target) then
		self:SetState("Patrol")
		return
	end
	local distance = (target.X + target.W / 2) - (self.X + self.W / 2)
	if math.abs(distance) > PATROL_PAUSE_DISTANCE then
		self.Facing = if distance > 0 then 1 else -1
	end
	local gap = math.abs(distance) - (self.W + target.W) / 2
	if gap > self.Stats.AttackRange then
		walk(self, self.Facing * self.Stats.ChaseSpeed * dt)
	elseif math.abs((target.Y + target.H) - (self.Y + self.H)) < self.H then
		self:SetState("Windup")
	end
end

-- Runs one step. Returns true on the step when the attack hits.
function EnemyBrain.Step(self: EnemyBrain, dt: number, target: Target): boolean
	self.StateTime += dt
	self.StaggerCooldown = math.max(0, self.StaggerCooldown - dt)
	if self.State == "Dead" then
		return false
	end

	-- Knockback and gravity
	walk(self, self.PushX * dt)
	self.PushX = if self.PushX > 0
		then math.max(0, self.PushX - PUSH_FRICTION * dt)
		else math.min(0, self.PushX + PUSH_FRICTION * dt)
	self.VelocityY = math.min(self.VelocityY + MovementConfig.Gravity * dt, MovementConfig.MaxFallSpeed)
	local newY, landed = Collision.MoveY(self.X, self.Y, self.W, self.H, self.VelocityY * dt, self.Map.Solids)
	self.Y = newY
	if landed then
		self.VelocityY = 0
	end

	local stats = self.Stats
	if self.State == "Patrol" then
		patrol(self, dt, target)
	elseif self.State == "Chase" then
		chase(self, dt, target)
	elseif self.State == "Windup" and self.StateTime >= stats.WindupTime then
		self:SetState("Strike")
		return true
	elseif self.State == "Strike" and self.StateTime >= stats.StrikeTime then
		self:SetState("Recover")
	elseif self.State == "Recover" and self.StateTime >= stats.RecoverTime then
		self:SetState("Chase")
	elseif self.State == "Stagger" and self.StateTime >= stats.StaggerTime then
		self:SetState("Chase")
	end
	return false
end

-- Brings a dead enemy back at its spawn point.
function EnemyBrain.Respawn(self: EnemyBrain)
	self.X, self.Y = self.SpawnX, self.SpawnY
	self.HP = self.Stats.HP
	self.VelocityY, self.PushX = 0, 0
	self:SetState("Patrol")
end

return EnemyBrain
```

## 16. MovementGuard

- Lokasi: **ServerScriptService > Astraria > Combat**
- Jenis: **ModuleScript**

```lua
--!strict
-- MovementGuard: checks the positions sent by a client.
-- Movement works like a bank account. It fills up at the hero's real speed and every
-- move spends from it. Teleporting or speed hacking spends more than there is.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local CombatConfig = require(Astraria.Config.CombatConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local Collision = require(Astraria.Shared.Collision)
local PlayerBody = require(Astraria.Shared.PlayerBody)

local Guard = CombatConfig.Guard
local WALL_TOLERANCE = 4
local GROUND_TOLERANCE = 45 -- positions arrive 20 times per second, so "near ground" is enough
local CHECKPOINT_TOLERANCE = 40

local MovementGuard = {}
MovementGuard.__index = MovementGuard

function MovementGuard.new(map: any, x: number, y: number, runSpeed: number)
	local self = setmetatable({
		Map = map,
		X = x, Y = y,
		W = MovementConfig.BodyWidth, H = MovementConfig.BodyHeight,
		SafeX = x, SafeY = y, -- last position near the ground
		Speed = runSpeed * Guard.SpeedTolerance,
		BankX = 0, BankUp = 0, BankDown = 0,
		AirTime = 0,
		SinceLastMove = 0,
	}, MovementGuard)
	self:Reset(x, y)
	return self
end

export type MovementGuard = typeof(MovementGuard.new(nil :: any, 0, 0, 0))

function MovementGuard.Reset(self: MovementGuard, x: number, y: number)
	self.X, self.Y = x, y
	self.SafeX, self.SafeY = x, y
	self.BankX = self.Speed * Guard.BankTime
	self.BankUp = Guard.UpSpeed * Guard.BankTime
	self.BankDown = Guard.DownSpeed * Guard.BankTime
	self.AirTime = 0
end

-- Sends the player back to the last safe place. The bank is NOT refilled,
-- otherwise a cheater could get free movement by being corrected again and again.
function MovementGuard.GoToSafePlace(self: MovementGuard)
	self.X, self.Y = self.SafeX, self.SafeY
	self.AirTime = 0
end

function MovementGuard.Step(self: MovementGuard, dt: number)
	self.BankX = math.max(self.BankX, math.min(self.BankX + self.Speed * dt, self.Speed * Guard.BankTime))
	self.BankUp = math.min(self.BankUp + Guard.UpSpeed * dt, Guard.UpSpeed * Guard.BankTime)
	self.BankDown = math.min(self.BankDown + Guard.DownSpeed * dt, Guard.DownSpeed * Guard.BankTime)
	self.SinceLastMove += dt
end

-- Extra distance for a dash or knockback that the server allowed.
function MovementGuard.Allow(self: MovementGuard, distance: number)
	self.BankX = math.min(self.BankX + distance, self.Speed * Guard.BankTime + distance)
end

function MovementGuard.IsInsideWall(self: MovementGuard, x: number, y: number): boolean
	for _, solid in self.Map.Solids do
		if solid.Kind == "Solid" and Collision.Overlaps(
			x + WALL_TOLERANCE, y + WALL_TOLERANCE, self.W - WALL_TOLERANCE * 2, self.H - WALL_TOLERANCE * 2,
			solid.X, solid.Y, solid.W, solid.H
		) then
			return true
		end
	end
	return false
end

function MovementGuard.IsNearGround(self: MovementGuard, x: number, y: number): boolean
	for _, solid in self.Map.Solids do
		if Collision.Overlaps(
			x, y + self.H - 1, self.W, GROUND_TOLERANCE,
			solid.X, solid.Y, solid.W, solid.H
		) then
			return true
		end
	end
	return false
end

-- The client moves itself to a checkpoint after falling into a pit.
function MovementGuard.IsPitRespawn(self: MovementGuard, x: number, y: number): boolean
	if self.Y + self.H < self.Map.PitY then
		return false
	end
	local point = PlayerBody.FindCheckpoint(self.Map, self.X)
	return math.abs(x + self.W / 2 - point.X) < CHECKPOINT_TOLERANCE
		and math.abs(y + self.H - point.Y) < CHECKPOINT_TOLERANCE
end

-- Returns true if the new position is possible. If false, the old position stays.
function MovementGuard.TryMove(self: MovementGuard, x: number, y: number): boolean
	if self:IsPitRespawn(x, y) then
		self:Reset(x, y)
		return true
	end
	local costX = math.abs(x - self.X)
	local deltaY = y - self.Y
	if costX > self.BankX
		or -deltaY > self.BankUp
		or deltaY > self.BankDown
		or x < -1 or x > self.Map.Width - self.W + 1
		or self:IsInsideWall(x, y)
	then
		return false
	end

	if self:IsNearGround(x, y) then
		self.AirTime = 0
		self.SafeX, self.SafeY = x, y
	else
		self.AirTime += math.min(self.SinceLastMove, 0.2)
		if self.AirTime > Guard.MaxAirTime then
			return false
		end
	end
	self.SinceLastMove = 0

	self.BankX -= costX
	if deltaY < 0 then
		self.BankUp += deltaY
	else
		self.BankDown -= deltaY
	end
	self.X, self.Y = x, y
	return true
end

return MovementGuard
```

## 17. CombatService

- Lokasi: **ServerScriptService > Astraria > Services**
- Jenis: **ModuleScript**

```lua
--!strict
-- CombatService: gives every player a CombatSession and connects it to the network.
-- The fight itself is inside Combat/CombatSession.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = ReplicatedStorage:WaitForChild("Astraria").Config
local CombatConfig = require(Config.CombatConfig)
local GameConfig = require(Config.GameConfig)
local CombatSession = require(script.Parent.Parent.Combat.CombatSession)
local RemoteGuard = require(script.Parent.RemoteGuard)

local CombatService = {}

local MAX_STEPS_PER_FRAME = 5
local ACTIONS = { Attack = true, Skill1 = true, Skill2 = true, Skill3 = true, Ultimate = true, Dash = true }

local sessions: { [Player]: any } = {}

local function isFacing(value: any): boolean
	return value == 1 or value == -1
end

function CombatService.Start()
	local map = require((Config.Maps :: any)[GameConfig.StartMap]) :: any
	local combatEvents = RemoteGuard.CreateToClient("CombatEvents", false)
	local enemySnapshot = RemoteGuard.CreateToClient("EnemySnapshot", true)

	RemoteGuard.CreateToServer("ClientReady", false, function()
		return true
	end, function(player)
		if not sessions[player] then
			sessions[player] = CombatSession.new(map, GameConfig.StartHero, Random.new())
		end
	end)

	-- order goes up with every message, so late packets can be ignored
	RemoteGuard.CreateToServer("PlayerMove", true, function(order, x, y, facing)
		return RemoteGuard.IsNumber(order) and RemoteGuard.IsNumber(x) and RemoteGuard.IsNumber(y) and isFacing(facing)
	end, function(player, order, x, y, facing)
		local session = sessions[player]
		if session then
			session:Move(order, x, y, facing)
		end
	end)

	RemoteGuard.CreateToServer("PlayerAction", false, function(order, x, y, facing, action)
		return RemoteGuard.IsNumber(order) and RemoteGuard.IsNumber(x) and RemoteGuard.IsNumber(y)
			and isFacing(facing) and type(action) == "string" and ACTIONS[action] == true
	end, function(player, order, x, y, facing, action)
		local session = sessions[player]
		if session then
			session:Move(order, x, y, facing)
			session:Action(action, order)
		end
	end)

	Players.PlayerRemoving:Connect(function(player)
		sessions[player] = nil
	end)

	local accumulator = 0
	local stepCount = 0
	RunService.Heartbeat:Connect(function(dt: number)
		accumulator = math.min(accumulator + dt, CombatConfig.ServerStep * MAX_STEPS_PER_FRAME)
		while accumulator >= CombatConfig.ServerStep do
			accumulator -= CombatConfig.ServerStep
			stepCount += 1
			for player, session in sessions do
				session:Step(CombatConfig.ServerStep)
				local events = session:TakeEvents()
				if #events > 0 then
					combatEvents:FireClient(player, events)
				end
				if stepCount % CombatConfig.StepsPerSnapshot == 0 then
					enemySnapshot:FireClient(player, stepCount, session:GetSnapshot())
				end
			end
		end
	end)
end

return CombatService
```

## 18. RemoteGuard

- Lokasi: **ServerScriptService > Astraria > Services**
- Jenis: **ModuleScript**

```lua
--!strict
-- RemoteGuard: creates RemoteEvents and protects them.
-- Every message from a client must pass the rate limit AND the type check,
-- otherwise it is dropped.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local CombatConfig = require(ReplicatedStorage:WaitForChild("Astraria").Config.CombatConfig)

local RemoteGuard = {}

local WARN_INTERVAL = 10

local folder = Instance.new("Folder")
folder.Name = "Remotes"
folder.Parent = ReplicatedStorage:WaitForChild("Astraria")

type Bucket = { Tokens: number, Time: number }
local buckets: { [Player]: { [string]: Bucket } } = {}
local lastWarning: { [Player]: number } = {}

local function warnOnce(player: Player, message: string)
	local now = os.clock()
	if now - (lastWarning[player] or -WARN_INTERVAL) >= WARN_INTERVAL then
		lastWarning[player] = now
		warn(`[Astraria] {player.Name}: {message}`)
	end
end

local function takeToken(player: Player, name: string): boolean
	if player.Parent ~= Players then
		return false -- already left
	end
	local limit = CombatConfig.RateLimits[name]
	local playerBuckets = buckets[player]
	if not playerBuckets then
		playerBuckets = {}
		buckets[player] = playerBuckets
	end
	local now = os.clock()
	local bucket = playerBuckets[name]
	if not bucket then
		bucket = { Tokens = limit.Burst, Time = now }
		playerBuckets[name] = bucket
	end
	bucket.Tokens = math.min(limit.Burst, bucket.Tokens + (now - bucket.Time) * limit.PerSecond)
	bucket.Time = now
	if bucket.Tokens < 1 then
		return false
	end
	bucket.Tokens -= 1
	return true
end

-- A real number: not text, not NaN, not infinite, not huge.
function RemoteGuard.IsNumber(value: any): boolean
	return type(value) == "number" and value == value and math.abs(value) < 1e6
end

function RemoteGuard.CreateToClient(name: string, unreliable: boolean): any
	local remote = Instance.new(if unreliable then "UnreliableRemoteEvent" else "RemoteEvent") :: any
	remote.Name = name
	remote.Parent = folder
	return remote
end

-- check(...) must return true for the message to reach handler(player, ...).
function RemoteGuard.CreateToServer(
	name: string, unreliable: boolean, check: (...any) -> boolean, handler: (Player, ...any) -> ()
)
	assert(CombatConfig.RateLimits[name], `Missing rate limit for {name}`)
	local remote = RemoteGuard.CreateToClient(name, unreliable)
	remote.OnServerEvent:Connect(function(player: Player, ...: any)
		if not takeToken(player, name) then
			warnOnce(player, `too many {name} messages`)
		elseif not check(...) then
			warnOnce(player, `bad {name} message`)
		else
			handler(player, ...)
		end
	end)
end

Players.PlayerRemoving:Connect(function(player)
	buckets[player] = nil
	lastWarning[player] = nil
end)

return RemoteGuard
```

## 19. ClientMain

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria**
- Jenis: **LocalScript**

```lua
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
```

## 20. CameraController

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > Controllers**
- Jenis: **ModuleScript**

```lua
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
```

## 21. CombatController

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > Controllers**
- Jenis: **ModuleScript**

```lua
--!strict
-- CombatController: sends attack requests to the server and shows the results.
-- Effects start at once so the game feels fast, but damage always comes from the server.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local CombatConfig = require(Astraria.Config.CombatConfig)
local GameConfig = require(Astraria.Config.GameConfig)
local HeroConfig = require(Astraria.Config.HeroConfig)
local MovementConfig = require(Astraria.Config.MovementConfig)
local SkillConfig = require(Astraria.Config.SkillConfig)
local CombatMath = require(Astraria.Shared.CombatMath)
local InputController = require(script.Parent.InputController)
local View = script.Parent.Parent.View
local CombatHud = require(View.CombatHud)
local EffectsView = require(View.EffectsView)
local EnemyView = require(View.EnemyView)
local Sprite = require(View.Sprite)

local SKILL_SLOTS = { "Skill1", "Skill2", "Skill3", "Ultimate" }
local EFFECT_LIFE = 0.18
local ACTION_TIME = 0.32 -- how long an attack animation shows
local WHITE = Color3.new(1, 1, 1)
local CRITICAL_COLOR = Color3.fromRGB(255, 196, 70)
local HURT_COLOR = Color3.fromRGB(255, 96, 96)

local CombatController = {}
CombatController.__index = CombatController

function CombatController.new(map: any, body: any, playerView: any, camera: any, actors: Frame, playerGui: PlayerGui)
	local remotes = Astraria:WaitForChild("Remotes")
	local hero = HeroConfig[GameConfig.StartHero]
	body.RunSpeed = MovementConfig.RunSpeed * hero.SPD / 100

	local self = setmetatable({
		Map = map, Body = body, PlayerView = playerView, Camera = camera, Actors = actors,
		Hero = hero,
		Effects = EffectsView.new(actors, map.Width, map.Height),
		Hud = CombatHud.new(playerGui, InputController.Tap),
		Enemies = {} :: { [number]: EnemyView.EnemyView },
		PlayerMove = remotes:WaitForChild("PlayerMove") :: any,
		PlayerAction = remotes:WaitForChild("PlayerAction") :: any,

		Started = false,
		Alive = true,
		Clock = 0,
		HP = hero.HP, MaxHP = hero.HP, Energy = 0,
		ReadyAt = {} :: { [string]: number },
		Order = 0, -- number of the last message sent
		MoveTimer = 0,
		LastDashCount = body.DashCount,
		LastSnapshot = 0,
		ClipIndex = 0,
		HasArt = Sprite.GetSheet("Characters") ~= nil,
	}, CombatController)

	local combatEvents = remotes:WaitForChild("CombatEvents") :: any
	local enemySnapshot = remotes:WaitForChild("EnemySnapshot") :: any
	local clientReady = remotes:WaitForChild("ClientReady") :: any

	combatEvents.OnClientEvent:Connect(function(events: { any })
		for _, event in events do
			self:HandleEvent(event)
		end
	end)
	enemySnapshot.OnClientEvent:Connect(function(order: number, snapshot: { any })
		if order <= self.LastSnapshot then
			return -- an old packet arrived late
		end
		self.LastSnapshot = order
		for id, data in snapshot do
			local enemy = self.Enemies[id]
			if enemy then
				enemy:SetData(data)
			end
		end
	end)
	self.Hud:SetVitals(self.HP, self.MaxHP, self.Energy, CombatConfig.MaxEnergy)
	clientReady:FireServer()
	return self
end

export type CombatController = typeof(CombatController.new(
	nil :: any, nil :: any, nil :: any, nil :: any, nil :: any, nil :: any
))

-------------------------------------------------------------------------------
-- Messages from the server
-------------------------------------------------------------------------------
local handlers: { [string]: (self: CombatController, event: any) -> () } = {}

function handlers.Start(self, event)
	for id, enemyKey in event.Enemies do
		self.Enemies[id] = EnemyView.new(self.Actors, enemyKey, self.Map.Width, self.Map.Height)
	end
	self.Started = true
end

function handlers.Vitals(self, event)
	self.HP, self.MaxHP, self.Energy = event.HP, event.MaxHP, event.Energy
	self.Hud:SetVitals(self.HP, self.MaxHP, self.Energy, CombatConfig.MaxEnergy)
end

function handlers.EnemyHit(self, event)
	local enemy = self.Enemies[event.Id]
	if enemy then
		enemy:Hit(event.HP)
		local text = if event.Critical then `{event.Damage}!` else tostring(event.Damage)
		self.Effects:ShowNumber(
			enemy.X + enemy.Stats.Width / 2, enemy.Y - 14, text,
			if event.Critical then CRITICAL_COLOR else WHITE,
			if event.Critical then 34 else 24
		)
	end
end

function handlers.PlayerHit(self, event)
	self.PlayerView:Flash()
	self.Effects:ShowNumber(self.Body.X + self.Body.W / 2, self.Body.Y, `-{event.Damage}`, HURT_COLOR, 28)
	self.Body:Knockback(event.PushX, -CombatConfig.KnockbackUp)
end

function handlers.PlayerDied(self, event)
	self.Alive = false
	self.PlayerView:SetDead(true)
	self.Hud:ShowMessage("DEFEATED")
end

function handlers.PlayerRespawned(self, event)
	self.Alive = true
	self.PlayerView:SetDead(false)
	self.Hud:ShowMessage(nil)
	self:PlaceBody(event.X, event.Y)
end

-- The server did not accept our position
function handlers.Correct(self, event)
	self:PlaceBody(event.X, event.Y)
end

-- The server refused a skill: show the real cooldown
function handlers.Rejected(self, event)
	self.ReadyAt[event.Slot] = self.Clock + event.Remaining
	self.Effects:RemoveProjectile(event.CastId)
end

function handlers.ProjectileEnd(self, event)
	self.Effects:RemoveProjectile(event.CastId)
end

function CombatController.HandleEvent(self: CombatController, event: any)
	local handler = handlers[event.Type]
	if handler then
		handler(self, event)
	end
end

function CombatController.PlaceBody(self: CombatController, x: number, y: number)
	self.Body:PlaceAt({ X = x + self.Body.W / 2, Y = y + self.Body.H })
	self.Camera:Snap()
end

-------------------------------------------------------------------------------
-- Messages to the server
-------------------------------------------------------------------------------
function CombatController.SendAction(self: CombatController, action: string): number
	self.Order += 1
	self.PlayerAction:FireServer(self.Order, self.Body.X, self.Body.Y, self.Body.Facing, action)
	return self.Order
end

local function showSkill(self: CombatController, skill: SkillConfig.Skill, castId: number)
	local body = self.Body
	self.ClipIndex = self.ClipIndex % #skill.Clips + 1
	self.PlayerView:PlayAction(skill.Clips[self.ClipIndex], math.max(ACTION_TIME, skill.Windup + 0.2))

	local x, y, w, h = CombatMath.GetHitbox(skill, body.X, body.Y, body.W, body.H, body.Facing)
	if skill.Kind == "Projectile" then
		self.Effects:AddProjectile(castId, x, y, w, h, body.Facing * (skill.Speed or 0), skill.Range or 0, skill.Color, skill.Effect)
		return
	end
	for hit = 1, skill.Hits do
		local delay = skill.Windup + (hit - 1) * skill.HitInterval
		if not self.HasArt then
			self.Effects:ShowBox(x, y, w, h, skill.Color, EFFECT_LIFE, delay)
		elseif skill.Effect and (hit == 1 or not skill.EffectOnce) then
			self.Effects:ShowPicture(skill.Effect, x, y + (skill.EffectY or 0), body.Facing, delay)
		end
	end
end

function CombatController.UseSkill(self: CombatController, slot: string)
	local skill = SkillConfig[self.Hero.Skills[slot]]
	if self.Clock < (self.ReadyAt[slot] or 0) or self.Energy < skill.EnergyCost then
		return
	end
	self.ReadyAt[slot] = self.Clock + skill.Cooldown
	self.Energy -= skill.EnergyCost
	showSkill(self, skill, self:SendAction(slot))
end

-- Call once per frame, after the physics steps.
function CombatController.Update(self: CombatController, dt: number)
	self.Clock += dt
	self.Effects:Update(dt)
	for _, enemy in self.Enemies do
		enemy:Update(dt)
	end

	local canAct = self.Started and self.Alive
	-- Always read the presses, so old presses do not fire later
	local attack = InputController.TakePress("Attack") or InputController.IsHeld("Attack")
	if attack and canAct then
		self:UseSkill("Attack")
	end
	for _, slot in SKILL_SLOTS do
		if InputController.TakePress(slot) and canAct then
			self:UseSkill(slot)
		end
		local skill = SkillConfig[self.Hero.Skills[slot]]
		local remaining = math.max(0, (self.ReadyAt[slot] or 0) - self.Clock)
		self.Hud:SetSkill(slot, remaining, skill.Cooldown, self.Energy >= skill.EnergyCost)
	end

	if self.Body.DashCount ~= self.LastDashCount then
		self.LastDashCount = self.Body.DashCount
		if canAct then
			self:SendAction("Dash")
		end
	end

	self.MoveTimer += dt
	if canAct and self.MoveTimer >= 1 / CombatConfig.MoveSendRate then
		self.MoveTimer = 0
		self.Order += 1
		self.PlayerMove:FireServer(self.Order, self.Body.X, self.Body.Y, self.Body.Facing)
	end
end

return CombatController
```

## 22. InputController

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > Controllers**
- Jenis: **ModuleScript**

```lua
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
```

## 23. TouchControls

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > Controllers**
- Jenis: **ModuleScript**

```lua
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
```

## 24. Animator

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
--!strict
-- Animator: plays frames from a sprite sheet on one ImageLabel.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
local Sprite = require(script.Parent.Sprite)

local Animator = {}
Animator.__index = Animator

local function create(sheetId: string, spriteKey: string, parent: Instance, zIndex: number)
	local sprite = ArtConfig.Sprites[spriteKey]
	local label = Sprite.NewImage(sheetId, parent, zIndex)
	label.Name = spriteKey
	label.Size = UDim2.fromOffset(sprite.W * ArtConfig.Scale, sprite.H * ArtConfig.Scale)
	return setmetatable({
		Label = label,
		Sprite = sprite,
		ClipName = "",
		Time = 0,
		Frame = 0, -- 0 = nothing drawn yet
		Facing = 1,
	}, Animator)
end

export type Animator = typeof(create("", "", nil :: any, 1))

-- Returns nil while the sprite sheet has no image ID, so the caller can use a box.
function Animator.new(spriteKey: string, parent: Instance, zIndex: number): Animator?
	local sheetId = Sprite.GetSheet(ArtConfig.Sprites[spriteKey].Sheet)
	return if sheetId then create(sheetId, spriteKey, parent, zIndex) else nil
end

local function showFrame(self: Animator, frame: number)
	self.Frame = frame
	local spot = self.Sprite.Clips[self.ClipName].Frames[frame]
	local width, height = self.Sprite.W, self.Sprite.H
	-- A negative width mirrors the picture
	if self.Facing > 0 then
		self.Label.ImageRectOffset = Vector2.new(spot[1], spot[2])
		self.Label.ImageRectSize = Vector2.new(width, height)
	else
		self.Label.ImageRectOffset = Vector2.new(spot[1] + width, spot[2])
		self.Label.ImageRectSize = Vector2.new(-width, height)
	end
end

-- Starts a clip. Does nothing if it is already playing, unless restart is true.
function Animator.Play(self: Animator, clipName: string, restart: boolean?)
	if self.ClipName ~= clipName or restart then
		self.ClipName = clipName
		self.Time = 0
		showFrame(self, 1)
	end
end

function Animator.SetFacing(self: Animator, facing: number)
	if facing ~= self.Facing then
		self.Facing = facing
		if self.Frame > 0 then
			showFrame(self, self.Frame)
		end
	end
end

function Animator.Update(self: Animator, dt: number)
	local clip = self.Sprite.Clips[self.ClipName]
	if not clip then
		return
	end
	self.Time += dt
	while self.Time >= clip.Times[self.Frame] do
		if self.Frame < #clip.Frames then
			self.Time -= clip.Times[self.Frame]
			showFrame(self, self.Frame + 1)
		elseif clip.Loop then
			self.Time -= clip.Times[self.Frame]
			showFrame(self, 1)
		else
			return -- stay on the last frame
		end
	end
end

-- True when a clip that does not loop has finished.
function Animator.IsFinished(self: Animator): boolean
	local clip = self.Sprite.Clips[self.ClipName]
	return clip ~= nil and not clip.Loop and self.Frame == #clip.Frames and self.Time >= clip.Times[self.Frame]
end

return Animator
```

## 25. CombatHud

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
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
```

## 26. EffectsView

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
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
```

## 27. EnemyView

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
--!strict
-- EnemyView: draws one enemy with HP bar, hit flash and attack warning.
-- Positions come from the server about 15 times per second and are smoothed here.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
local EnemyConfig = require(Astraria.Config.EnemyConfig)
local Animator = require(script.Parent.Animator)
local Sprite = require(script.Parent.Sprite)

local FOLLOW_SPEED = 16
local SNAP_DISTANCE = 200
local FLASH_TIME = 0.1
local WARNING_COLOR = Color3.fromRGB(255, 70, 70)
local WHITE = Color3.new(1, 1, 1)

-- enemy state on the server -> animation clip
local CLIPS = {
	Patrol = "Walk", Chase = "Walk", Windup = "Windup", Strike = "Strike",
	Recover = "Recover", Stagger = "Hurt", Dead = "Dead",
}

local EnemyView = {}
EnemyView.__index = EnemyView

function EnemyView.new(parent: Frame, enemyKey: string, mapWidth: number, mapHeight: number)
	local stats = EnemyConfig[enemyKey]
	local body = Sprite.new({
		X = 0, Y = 0, W = stats.Width, H = stats.Height, Color = stats.Color,
	}, parent, 5)
	body.Name = enemyKey
	body.Visible = false

	-- With a picture, the body box is invisible and only holds the picture, bar and warning
	local animator = Animator.new(stats.Sprite, body, 1)
	local usesPlaceholder = animator == nil
	if animator then
		body.BackgroundTransparency = 1
		local sprite = ArtConfig.Sprites[stats.Sprite]
		animator.Label.Position = UDim2.fromOffset(
			(stats.Width - sprite.W * ArtConfig.Scale) / 2,
			stats.Height - (sprite.H - 1) * ArtConfig.Scale
		)
	end
	local eye = Sprite.new({ X = 0, Y = 12, W = 9, H = 9, Color = Color3.fromRGB(255, 90, 90) }, body, 1)
	eye.Visible = usesPlaceholder

	-- Red area = where the attack is about to hit
	local warning = Sprite.new({
		X = 0, Y = -10, W = stats.StrikeWidth, H = stats.Height + 10, Color = WARNING_COLOR, Transparency = 0.65,
	}, body, 0)
	warning.Name = "Warning"
	warning.Visible = false

	local mark = Instance.new("TextLabel")
	mark.Name = "WarningMark"
	mark.AnchorPoint = Vector2.new(0.5, 1)
	mark.BackgroundTransparency = 1
	mark.Position = UDim2.new(0.5, 0, 0, -16)
	mark.Size = UDim2.fromOffset(40, 34)
	mark.Font = Enum.Font.Arcade
	mark.Text = "!"
	mark.TextColor3 = WARNING_COLOR
	mark.TextSize = 34
	mark.Visible = false
	mark.Parent = body

	local barBack = Sprite.new({ X = -8, Y = -14, W = stats.Width + 16, H = 7, Color = Color3.fromRGB(16, 20, 48) }, body, 2)
	local bar = Sprite.new({ X = 0, Y = 0, W = 0, H = 0, Color = Color3.fromRGB(236, 80, 92) }, barBack, 1)
	bar.Name = "HP"

	return setmetatable({
		Stats = stats,
		MapWidth = mapWidth, MapHeight = mapHeight,
		Animator = animator,
		BarBack = barBack,
		Body = body, Eye = eye, Warning = warning, Mark = mark, Bar = bar,
		X = 0, Y = 0, TargetX = 0, TargetY = 0,
		Facing = 1,
		State = "Dead",
		Seen = false, -- true after the first position arrives
		HP = stats.HP,
		FlashTimer = 0,
	}, EnemyView)
end

export type EnemyView = typeof(EnemyView.new(nil :: any, "", 0, 0))

-- data = { x, y, facing, state, HP }, see CombatSession.GetSnapshot
function EnemyView.SetData(self: EnemyView, data: { any })
	local wasDead = self.State == "Dead"
	self.Seen = true
	self.TargetX, self.TargetY, self.Facing, self.State, self.HP = data[1], data[2], data[3], data[4], data[5]
	if wasDead or math.abs(self.TargetX - self.X) > SNAP_DISTANCE then
		self.X, self.Y = self.TargetX, self.TargetY
	end
end

function EnemyView.Hit(self: EnemyView, hp: number)
	self.HP = hp
	self.FlashTimer = FLASH_TIME
end

function EnemyView.Update(self: EnemyView, dt: number)
	local blend = 1 - math.exp(-FOLLOW_SPEED * dt)
	self.X += (self.TargetX - self.X) * blend
	self.Y += (self.TargetY - self.Y) * blend
	self.FlashTimer = math.max(0, self.FlashTimer - dt)

	local stats = self.Stats
	local dead = self.State == "Dead"
	local animator = self.Animator
	if animator then
		animator:SetFacing(self.Facing)
		animator:Play(CLIPS[self.State])
		animator:Update(dt)
		animator.Label.ImageTransparency = if self.FlashTimer > 0 then 0.45 else 0
	else
		self.Body.BackgroundColor3 = if self.FlashTimer > 0 then WHITE else stats.Color
	end
	-- Keep a dead enemy on screen until its death animation ends
	self.Body.Visible = self.Seen and (not dead or (animator ~= nil and not animator:IsFinished()))
	self.BarBack.Visible = not dead
	self.Body.Position = UDim2.fromScale(self.X / self.MapWidth, self.Y / self.MapHeight)
	self.Bar.Size = UDim2.fromScale(math.clamp(self.HP / stats.HP, 0, 1), 1)
	self.Eye.Position = UDim2.fromOffset(if self.Facing > 0 then stats.Width - 14 else 5, 12)

	local warning = self.State == "Windup" or self.State == "Strike"
	self.Mark.Visible = warning
	self.Warning.Visible = warning
	self.Warning.Position = UDim2.fromOffset(if self.Facing > 0 then stats.Width else -stats.StrikeWidth, -10)
	self.Warning.BackgroundTransparency = if self.State == "Strike" then 0.5 else 0.75
end

return EnemyView
```

## 28. MapView

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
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
```

## 29. PlayerView

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
--!strict
-- PlayerView: draws the hero. Uses the animated sprite when it is uploaded,
-- otherwise a blue box with a small "eye". The dash leaves a short trail.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Astraria = ReplicatedStorage:WaitForChild("Astraria")
local ArtConfig = require(Astraria.Config.ArtConfig)
local Animator = require(script.Parent.Animator)
local Sprite = require(script.Parent.Sprite)

local TRAIL_COUNT = 5
local TRAIL_INTERVAL = 0.03
local TRAIL_LIFE = 0.22
local FLASH_TIME = 0.12
local HURT_TIME = 0.25
local HERO_COLOR = Color3.fromRGB(96, 170, 255)
local HURT_COLOR = Color3.fromRGB(255, 80, 80)
local WHITE = Color3.new(1, 1, 1)

local PlayerView = {}
PlayerView.__index = PlayerView

function PlayerView.new(
	parent: Frame, spriteKey: string, width: number, height: number, mapWidth: number, mapHeight: number
)
	local animator = Animator.new(spriteKey, parent, 11)
	local artSize = if animator then animator.Label.Size else UDim2.fromOffset(width, height)

	-- The trail is created once and reused, which is cheaper than creating new labels
	local trail = {}
	for _ = 1, TRAIL_COUNT do
		local label
		if animator then
			label = Sprite.NewImage(animator.Label.Image, parent, 10)
			label.Size = artSize
			label.ImageColor3 = HERO_COLOR
		else
			label = Sprite.new({ X = 0, Y = 0, W = width, H = height, Color = HERO_COLOR }, parent, 10)
		end
		label.Name = "DashTrail"
		label.Visible = false
		table.insert(trail, { Label = label, Life = 0 })
	end

	local box, eye = nil, nil
	if not animator then
		box = Sprite.new({ X = 0, Y = 0, W = width, H = height, Color = HERO_COLOR }, parent, 11)
		box.Name = "Hero"
		eye = Sprite.new({ X = 0, Y = 14, W = 8, H = 10, Color = Color3.fromRGB(16, 20, 48) }, box, 1)
	end

	-- The picture is bigger than the hitbox: line up the feet and the middle
	local sprite = ArtConfig.Sprites[spriteKey]
	return setmetatable({
		Animator = animator,
		Box = box :: ImageLabel?,
		Eye = eye :: ImageLabel?,
		OffsetX = if animator then (width - sprite.W * ArtConfig.Scale) / 2 else 0,
		OffsetY = if animator then height - (sprite.H - 1) * ArtConfig.Scale else 0,
		Trail = trail,
		NextTrail = 1,
		TrailTimer = 0,
		FlashTimer = 0,
		ActionClip = nil :: string?, -- attack or hurt clip that plays over running
		ActionTimer = 0,
		Dead = false,
		Width = width,
		MapWidth = mapWidth,
		MapHeight = mapHeight,
	}, PlayerView)
end

export type PlayerView = typeof(PlayerView.new(nil :: any, "", 0, 0, 0, 0))

-- Plays a clip once, for example an attack.
function PlayerView.PlayAction(self: PlayerView, clipName: string, seconds: number)
	self.ActionClip = clipName
	self.ActionTimer = seconds
	if self.Animator then
		self.Animator:Play(clipName, true)
	end
end

-- Turns red for a moment after taking damage.
function PlayerView.Flash(self: PlayerView)
	self.FlashTimer = FLASH_TIME
	self:PlayAction("Hurt", HURT_TIME)
end

function PlayerView.SetDead(self: PlayerView, dead: boolean)
	self.Dead = dead
	self.ActionTimer = 0
	if self.Box then
		self.Box.BackgroundTransparency = if dead then 0.7 else 0
	end
end

local function updateAnimation(self: PlayerView, animator: Animator.Animator, dt: number, facing: number, state: string)
	animator:SetFacing(facing)
	if self.Dead then
		animator:Play("Dead")
	elseif state == "Dash" then
		self.ActionTimer = 0
		animator:Play("Dash")
	elseif self.ActionTimer > 0 and self.ActionClip then
		animator:Play(self.ActionClip)
	else
		animator:Play(state)
	end
	animator:Update(dt)
end

local function updateTrail(self: PlayerView, dt: number, position: UDim2, state: string)
	self.TrailTimer -= dt
	if state == "Dash" and self.TrailTimer <= 0 then
		self.TrailTimer = TRAIL_INTERVAL
		local ghost = self.Trail[self.NextTrail]
		self.NextTrail = self.NextTrail % TRAIL_COUNT + 1
		ghost.Life = TRAIL_LIFE
		ghost.Label.Position = position
		if self.Animator then
			ghost.Label.ImageRectOffset = self.Animator.Label.ImageRectOffset
			ghost.Label.ImageRectSize = self.Animator.Label.ImageRectSize
		end
	end
	for _, ghost in self.Trail do
		ghost.Life = math.max(0, ghost.Life - dt)
		ghost.Label.Visible = ghost.Life > 0
		local transparency = 1 - 0.5 * ghost.Life / TRAIL_LIFE
		if self.Animator then
			ghost.Label.ImageTransparency = transparency
		else
			ghost.Label.BackgroundTransparency = transparency
		end
	end
end

function PlayerView.Update(self: PlayerView, dt: number, x: number, y: number, facing: number, state: string)
	self.FlashTimer = math.max(0, self.FlashTimer - dt)
	self.ActionTimer = math.max(0, self.ActionTimer - dt)
	local flashing = self.FlashTimer > 0
	local position = UDim2.fromScale((x + self.OffsetX) / self.MapWidth, (y + self.OffsetY) / self.MapHeight)

	if self.Animator then
		self.Animator.Label.Position = position
		self.Animator.Label.ImageColor3 = if flashing then HURT_COLOR else WHITE
		updateAnimation(self, self.Animator, dt, facing, state)
	elseif self.Box and self.Eye then
		self.Box.Position = position
		self.Box.BackgroundColor3 = if flashing then HURT_COLOR else HERO_COLOR
		self.Eye.Position = UDim2.fromOffset(if facing > 0 then self.Width - 14 else 6, 14)
	end
	updateTrail(self, dt, position, state)
end

return PlayerView
```

## 30. Sprite

- Lokasi: **StarterPlayer > StarterPlayerScripts > Astraria > View**
- Jenis: **ModuleScript**

```lua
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
```

