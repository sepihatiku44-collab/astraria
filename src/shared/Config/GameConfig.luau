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
