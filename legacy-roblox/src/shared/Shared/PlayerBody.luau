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
