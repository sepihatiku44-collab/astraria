-- Combat tests: server rules (CombatSession, MovementGuard, EnemyBrain, RemoteGuard).
local Map = require(SHARED.Config.Maps.SakuraCastle)
local Session = require(SERVER.Combat.CombatSession)
local SkillConfig = require(SHARED.Config.SkillConfig)
local CombatMath = require(SHARED.Shared.CombatMath)
local PlayerBody = require(SHARED.Shared.PlayerBody)
local DT = 1 / 30
local fixed = { NextNumber = function(_, a) return if a then 0 else 0.99 end } -- no crit, no spread
local critical = { NextNumber = function(_, a) return 0 end }
local order = 0
local function new(random) order = 0 local s = Session.new(Map, "Toma", random or fixed); s:TakeEvents() return s end
local function put(s, x, feet) s.Guard:Reset(x, (feet or 1040) - 60) end
local function act(s, slot) order += 1 s:Action(slot, order) end
local function run(s, seconds) for _ = 1, math.round(seconds / DT) do s:Step(DT) end end
local function count(s, kind) local n, last = 0, nil for _, e in s.Events do if e.Type == kind then n += 1 last = e end end return n, last end
local function freeze(s) for _, e in s.Enemies do e.Stats = table.clone(e.Stats); e.Stats.AggroRange = 0 e.Stats.PatrolSpeed = 0 end end

ok("damage formula", CombatMath.GetDamage(40, 1, 100, 0) == 20)
ok("damage never below 1", CombatMath.GetDamage(1, 0.1, 9999, 0) == 1)

local s = new(); freeze(s); put(s, 575); act(s, "Attack"); run(s, 0.3)
ok("attack in range hits", count(s, "EnemyHit") == 1 and s.Enemies[1].HP == 220 - 36, s.Enemies[1].HP)
s = new(); freeze(s); put(s, 575); s.Facing = -1; act(s, "Attack"); run(s, 0.3)
ok("attack facing away misses", count(s, "EnemyHit") == 0)
s = new(); freeze(s); put(s, 200); act(s, "Attack"); run(s, 0.3)
ok("attack out of range misses", count(s, "EnemyHit") == 0)
s = new(critical); freeze(s); put(s, 575); act(s, "Attack"); run(s, 0.3)
ok("critical hit", select(2, count(s, "EnemyHit")).Damage == 55 or select(2, count(s, "EnemyHit")).Damage == 54, select(2, count(s, "EnemyHit")).Damage)

s = new(); freeze(s); put(s, 575); s.Enemies[1].HP = 1e6; local spam = 0
for _ = 1, 30 * 10 do s.Enemies[1].X = 618 act(s, "Attack"); s:Step(DT) end
spam = count(s, "EnemyHit"); ok("spamming cannot beat the cooldown", spam <= 30 and spam >= 24, spam)
s = new(); freeze(s); put(s, 575); s.Enemies[1].HP = 1e6
for i = 1, 3 do act(s, "Attack"); run(s, 0.4) end
local hits = {} for _, e in s.Events do if e.Type == "EnemyHit" then table.insert(hits, e.Damage) end end
ok("third combo hit is stronger", hits[3] > hits[1] and hits[1] == hits[2], hits[1], hits[3])

s = new(); act(s, "Ultimate"); ok("ultimate needs energy", count(s, "Rejected") == 1)
s = new(); freeze(s); put(s, 575); s.Energy = 100; s.Enemies[1].HP = 1e6; act(s, "Ultimate"); run(s, 2)
ok("ultimate hits 6 times and spends energy", count(s, "EnemyHit") == 6 and s.Energy == 0, count(s, "EnemyHit"))
s = new(); freeze(s); put(s, 200); act(s, "Skill2"); run(s, 1.2)
ok("projectile hits far enemy once", count(s, "EnemyHit") == 1 and count(s, "ProjectileEnd") == 1)
s = new(); freeze(s); put(s, 730); act(s, "Skill2"); run(s, 1.2)
ok("projectile stops at a wall", count(s, "ProjectileEnd") == 1 and s.Time > 0 and #s.Projectiles == 0)
s = new(); freeze(s); put(s, 575); s.Enemies[1].HP = 1e6; act(s, "Skill3"); run(s, 1); ok("area hits 3 times", count(s, "EnemyHit") == 3)

s = new(); freeze(s); put(s, 575); s.Enemies[1].HP = 1; act(s, "Attack"); run(s, 0.3)
ok("enemy dies", s.Enemies[1].State == "Dead" and select(2, count(s, "EnemyHit")).Died)
act(s, "Attack"); run(s, 0.4); ok("dead enemy takes no hits", count(s, "EnemyHit") == 1)
run(s, 4); ok("enemy respawns", s.Enemies[1].State ~= "Dead" and s.Enemies[1].HP == 220)

s = new(); put(s, 560); local windupAt, hitAt
for i = 1, 120 do s:Step(DT) if not windupAt and s.Enemies[1].State == "Windup" then windupAt = s.Time end if not hitAt and count(s, "PlayerHit") > 0 then hitAt = s.Time end end
ok("enemy warns before hitting", windupAt and hitAt and hitAt - windupAt > 0.5, hitAt and hitAt - windupAt)
ok("player loses HP", s.HP < 300, s.HP)
s = new(); put(s, 560); while s.Enemies[1].State ~= "Windup" do s:Step(DT) end
while s.Enemies[1].StateTime < 0.45 do s:Step(DT) end act(s, "Dash"); run(s, 0.2)
ok("dash avoids the hit", s.HP == 300)
s = new(); put(s, 560); run(s, 60); local died = count(s, "PlayerDied")
ok("player dies and respawns", died >= 1 and count(s, "PlayerRespawned") >= 1, died)
s = new(); s.Alive = false; s.RespawnAt = 1e9; act(s, "Attack"); ok("dead player cannot attack", #s.PendingHits == 0)

for _, id in { 1, 2, 3 } do
	s = new(); local e = s.Enemies[id]; local lo, hi = 1e9, -1e9
	for _ = 1, 3000 do s:Step(DT) lo = math.min(lo, e.X) hi = math.max(hi, e.X) end
	ok(`enemy {id} patrols and stays on the ground`, hi - lo > 100 and e.Y + e.H == 1040, lo, hi)
end

-- Movement guard: real play passes, cheats do not
local function play(seconds, drop, seed)
	math.randomseed(seed)
	local s = new(); freeze(s); local b = PlayerBody.new(Map); local t, move, corrections = 0, 1, 0
	local dashes = 0
	for i = 1, seconds * 60 do
		if i % 45 == 0 then move = if math.random() < 0.6 then 1 else math.random(-1, 1) end
		b:Step(1 / 60, { Move = move, JumpPressed = math.random() < 0.06, JumpHeld = math.random() < 0.95, DashPressed = math.random() < 0.05 })
		if b.DashCount ~= dashes then dashes = b.DashCount order += 1 s:Move(order, b.X, b.Y, b.Facing) s:Action("Dash", order) end
		if i % 3 == 0 and math.random() > drop then order += 1 s:Move(order, b.X, b.Y, b.Facing) end
		if i % 2 == 0 then s:Step(DT) end
		if i > 60 then for _, e in s:TakeEvents() do if e.Type == "Correct" then corrections += 1 b:PlaceAt({ X = e.X + 18, Y = e.Y + 60 }) end end else s:TakeEvents() end
	end
	return corrections, b.Respawns
end
local c, r = 0, 0
for seed = 1, 10 do local a, b = play(120, 0, seed) c += a r += b end
ok("20 min of normal play: no false corrections", c == 0, c, "pit falls " .. r)
c = 0 for seed = 1, 10 do c += play(120, 0.1, seed) end
ok("same with 10% packet loss: almost none", c <= 3, c)

s = new(); order += 1 s:Move(order, 3000, 980, 1); ok("teleport blocked", s.Guard.X < 200 and count(s, "Correct") == 1)
s = new(); put(s, 800); order += 1 s:Move(order, 880, 980, 1); ok("inside a wall blocked", s.Guard.X == 800, s.Guard.X)
local Brain = require(SERVER.Combat.EnemyBrain)
local e = Brain.new(1, "InkImp", 1760, 1040, Map)
for _ = 1, 300 do e:Step(DT, { X = 1450, Y = 980, W = 36, H = 60, Alive = true }) end
ok("enemy does not fall into a pit", e.X >= 1680 and e.Y + e.H == 1040, e.X)
local function cheat(step)
	local s = new(); freeze(s); local x = 142
	for i = 1, 300 do
		order += 1 s:Move(order, math.min(x + step, 790), 980, 1) s:Step(DT) x = s.Guard.X
		if x >= 780 then return i * DT end
	end
	return 10
end
local t = cheat(60); ok("speed hack (1800/s) is not faster than about 1 s of saved movement", t >= 0.7, t)
s = new(); freeze(s); local top = 0
for i = 1, 300 do order += 1 s:Move(order, 142, 700, 1) s:Step(DT) if i > 200 then top += if s.Guard.Y < 900 then 1 else 0 end end
ok("flying is sent back to the ground", count(s, "Correct") >= 1, count(s, "Correct"))
s = new(); order = 5 s:Move(5, 150, 980, 1) s:Move(4, 160, 980, 1); ok("late packet ignored", s.Guard.X == 150)

-- RemoteGuard
local RemoteGuard = require(SERVER.Services.RemoteGuard)
local got = 0
RemoteGuard.CreateToServer("PlayerAction", false, function(n) return RemoteGuard.IsNumber(n) end, function() got += 1 end)
local remote = SHARED.Remotes.PlayerAction
for _ = 1, 100 do remote.OnServerEvent:Fire(LOCAL_PLAYER, 1) end
ok("rate limit stops a flood", got == 20, got)
NOW += 1 got = 0 for _ = 1, 100 do remote.OnServerEvent:Fire(LOCAL_PLAYER, 1) end
ok("rate limit refills slowly", got == 12, got)
NOW += 10 got = 0 for _, bad in { 0 / 0, math.huge, -math.huge, "1", {}, true, 1e9 } do remote.OnServerEvent:Fire(LOCAL_PLAYER, bad) end remote.OnServerEvent:Fire(LOCAL_PLAYER)
ok("bad values rejected", got == 0, got)
finish()
