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
