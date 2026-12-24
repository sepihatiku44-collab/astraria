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
