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
