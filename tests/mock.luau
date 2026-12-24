-- A tiny fake of the Roblox API. Only what Astraria uses.
SOURCES = {}
local loaded = {}
NOW = 0
QUEUE = {}
LATENCY = 0
WARNINGS = {}
local os = { clock = function() return NOW end }
local function warn(...) table.insert(WARNINGS, tostring((...))) end
local task = { spawn = function(f, ...) f(...) end, wait = function() end }
local function signal()
	local list = {}
	return { Connect = function(_, f) table.insert(list, f) end, Fire = function(_, ...) for _, f in list do f(...) end end }
end
local function later(f) table.insert(QUEUE, { NOW + LATENCY, f }) end
function flush()
	local q = QUEUE; QUEUE = {}
	for _, item in q do if item[1] <= NOW then item[2]() else table.insert(QUEUE, item) end end
end
local V = function(...) return { ... } end
local Color3 = { fromRGB = V, new = V }
local ColorSequence, UDim, Vector2 = { new = V }, { new = V }, { new = V }
local UDim2 = { new = V, fromScale = function(x, y) assert(x == x and y == y, "NaN position") return { x, 0, y, 0 } end, fromOffset = function(x, y) assert(x == x and y == y, "NaN") return { 0, x, 0, y } end }
local Enum = setmetatable({}, { __index = function(t, group)
	local g = setmetatable({}, { __index = function(g, k) local v = group .. "." .. k; rawset(g, k, v) return v end }); rawset(t, group, g) return g end })
local Random = { new = function(seed)
	if seed then math.randomseed(seed) end
	return { NextInteger = function(_, a, b) return math.random(a, b) end, NextNumber = function(_, a, b) return if a then a + (b - a) * math.random() else math.random() end }
end }
local SIGNALS = {}
for _, n in { "InputBegan", "InputEnded", "InputChanged", "WindowFocusReleased", "TextBoxFocused", "MenuOpened", "LastInputTypeChanged", "PlayerAdded", "PlayerRemoving", "Heartbeat", "RenderStepped", "OnServerEvent", "OnClientEvent" } do SIGNALS[n] = true end
local methods = {}
local meta = {}
function meta.__index(self, key)
	local d = rawget(self, "_d")
	if d.props[key] ~= nil then return d.props[key] end
	if methods[key] then return methods[key] end
	if SIGNALS[key] then d.props[key] = signal() return d.props[key] end
	for _, c in d.children do if c.Name == key then return c end end
	if key == "AbsoluteSize" then return { X = 1280, Y = 720 } end
	if key == "AbsolutePosition" then return { X = 0, Y = 0 } end
	return nil
end
function meta.__newindex(self, key, value)
	local d = rawget(self, "_d")
	if key == "Parent" then
		if d.props.Parent then local l = rawget(d.props.Parent, "_d").children; local i = table.find(l, self); if i then table.remove(l, i) end end
		if value then table.insert(rawget(value, "_d").children, self) end
	end
	d.props[key] = value
	if d.changed[key] then d.changed[key]:Fire() end
end
local Instance = { new = function(class) return setmetatable({ _d = { props = { ClassName = class, Name = class }, children = {}, changed = {} } }, meta) end }
function methods.WaitForChild(self, name) return assert(self[name], "missing child " .. name) end
function methods.Destroy(self) self.Parent = nil end
function methods.GetPropertyChangedSignal(self, key) local d = rawget(self, "_d"); d.changed[key] = d.changed[key] or signal() return d.changed[key] end
function methods.FireServer(self, ...) local a = table.pack(...) later(function() self.OnServerEvent:Fire(LOCAL_PLAYER, table.unpack(a, 1, a.n)) end) end
function methods.FireClient(self, player, ...) local a = table.pack(...) later(function() self.OnClientEvent:Fire(table.unpack(a, 1, a.n)) end) end
function methods.SetCoreGuiEnabled() end
function methods.SetCore() end
function methods.GetPlayers(self) return { LOCAL_PLAYER } end
local services = {}
local game = { GetService = function(_, name) services[name] = services[name] or Instance.new(name) services[name].Name = name return services[name] end }
local function folder(parent, name) local f = Instance.new("Folder"); f.Name = name; f.Parent = parent return f end
SHARED = folder(game:GetService("ReplicatedStorage"), "Astraria")
SERVER = folder(game:GetService("ServerScriptService"), "Astraria")
CLIENT = folder(game:GetService("StarterPlayer"), "Astraria")
LOCAL_PLAYER = Instance.new("Player"); LOCAL_PLAYER.Name = "Tester"; LOCAL_PLAYER.Parent = game:GetService("Players")
game:GetService("Players").LocalPlayer = LOCAL_PLAYER
folder(LOCAL_PLAYER, "PlayerGui")
game:GetService("Workspace").CurrentCamera = Instance.new("Camera")
game:GetService("UserInputService").TouchEnabled = false
game:GetService("UserInputService").KeyboardEnabled = true
function require(m) if loaded[m] == nil then loaded[m] = SOURCES[m](m) end return loaded[m] end
FAILS = 0
function ok(name, condition, ...) if not condition then FAILS += 1 end print(if condition then "PASS" else "FAIL", name, ...) end
function finish() print(if FAILS == 0 then "DONE" else "FAILED", FAILS) end
