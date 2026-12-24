-- Whole game: real server + real client talking through a fake network with 80 ms delay.
local Run = game:GetService("RunService")
local UIS = game:GetService("UserInputService")
LATENCY = 0.08
if ART then -- pretend the sprite sheets are uploaded
	local AssetConfig = require(SHARED.Config.AssetConfig)
	AssetConfig.Characters, AssetConfig.Scenery = "Characters", "Scenery"
end
require(SERVER.ServerMain)
require(CLIENT.ClientMain)
local gui = LOCAL_PLAYER.PlayerGui
local function frame(n) for _ = 1, n do NOW += 1 / 60 flush() Run.Heartbeat:Fire(1 / 60) Run.RenderStepped:Fire(1 / 60) end end
local function key(k, down) (if down then UIS.InputBegan else UIS.InputEnded):Fire({ KeyCode = Enum.KeyCode[k], UserInputType = Enum.UserInputType.Keyboard }, false) end
local function mouse(down) (if down then UIS.InputBegan else UIS.InputEnded):Fire({ KeyCode = "KeyCode.Unknown", UserInputType = Enum.UserInputType.MouseButton1 }, false) end
local hud = gui.CombatHud.Holder
local function energy() local t = "" for _, c in rawget(hud, "_d").children do local v = c.Value if v and v.Text and v.Text:find("ENERGY") then t = v.Text end end return tonumber(t:match("%d+")) or -1 end
local function hp() for _, c in rawget(hud, "_d").children do local v = c.Value if v and v.Text and v.Text:find("^HP") then return tonumber(v.Text:match("%d+")) end end return -1 end
frame(60)
local actors = gui.GameView.Stage.World.Actors
local imps = 0 for _, c in rawget(actors, "_d").children do if c.Name == "InkImp" and c.Visible then imps += 1 end end
ok("3 enemies appear", imps == 3, imps)
key("D", true) frame(70) key("D", false) frame(10)
-- the imp ran past the player, so turn around first
local hits = 0
SHARED.Remotes.CombatEvents.OnClientEvent:Connect(function(events) for _, e in events do if e.Type == "EnemyHit" then hits += 1 end end end)
key("A", true) frame(2) key("A", false)
mouse(true) frame(120) mouse(false)
ok("holding attack hits and gains energy", hits >= 3 and energy() >= hits * 5, hits, energy())
key("Z", true) frame(3) key("Z", false) frame(3)
ok("skill button shows cooldown", hud.Skills.Skill1.Label.Text ~= "Z", hud.Skills.Skill1.Label.Text)
local dead, low, ult = false, 300, false
for i = 1, 60 * 90 do
	if i % 200 == 0 then key(if i % 400 == 0 then "A" else "D", true) end
	if i % 200 == 30 then key("A", false) key("D", false) end
	if i % 7 == 0 and i > 2400 then mouse(true) end
	if i % 7 == 3 then mouse(false) end
	if i > 2400 and i % 50 == 0 then for _, k in { "Z", "X", "C", "V", "LeftShift", "Space" } do key(k, true) key(k, false) end end
	local before = energy() frame(1) if before == 100 and energy() == 0 then ult = true end
	low = math.min(low, hp()) if hud.Message.Visible then dead = true end
end
ok("enemies hurt the player", low < 300, low)
ok("player was defeated at least once", dead)
ok("ultimate used", ult)
ok("no warnings on the server", #WARNINGS == 0, WARNINGS[1])
for _, e in { "Touch" } do UIS.LastInputTypeChanged:Fire(Enum.UserInputType.Touch) end frame(5)
ok("touch layout turns on", gui.TouchControls.Enabled == true)
finish()
