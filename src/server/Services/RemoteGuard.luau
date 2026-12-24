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
