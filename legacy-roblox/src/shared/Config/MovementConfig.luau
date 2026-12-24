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
