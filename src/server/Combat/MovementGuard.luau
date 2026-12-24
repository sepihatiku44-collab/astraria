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
