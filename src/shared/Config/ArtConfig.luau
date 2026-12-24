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
