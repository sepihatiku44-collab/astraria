-- Movement tests: PlayerBody and the map.
local PlayerBody=require(SHARED.Shared.PlayerBody)
local Collision=require(SHARED.Shared.Collision)
local Map=require(SHARED.Config.Maps.SakuraCastle)
local dt=1/60
local function I(m,jp,jh,d) return {Move=m or 0,JumpPressed=jp or false,JumpHeld=jh or false,DashPressed=d or false} end
local function at(x,y) local b=PlayerBody.new(Map); b:PlaceAt({X=x,Y=y or 1040}); b:Step(dt,I()); return b end
local function height(hold) local b=at(160);local m=b.Y;local y0=b.Y
 for i=1,60 do b:Step(dt,I(0,i==1,i<=hold)); m=math.min(m,b.Y) end return y0-m,b.Grounded end
local h,g=height(60); ok("full jump",h>130 and h<160 and g,h)
local s=height(3); ok("short jump lower",s<h*.6,s)
local b=at(160); for i=1,60 do b:Step(dt,I(1)) end ok("run speed",math.abs(b.VelocityX-320)<1 and b.Grounded and b.State=="Run")
b=at(160); for i=1,600 do b:Step(dt,I(-1)) end ok("left edge",b.X==0)
b=at(700); for i=1,120 do b:Step(dt,I(1)) end ok("wall stops",b.X+b.W==860,b.X)
b=at(700); for i=1,90 do b:Step(dt,I(1,false,false,i%5==0)) end ok("dash vs wall",b.X+b.W==860,b.X)
b=at(160); local x0=b.X; b:Step(dt,I(0,false,false,true)); ok("dash state",b.State=="Dash" and b.Grounded); for i=1,30 do b:Step(dt,I()) end ok("ground dash dist",b.X-x0>120 and b.X-x0<200,b.X-x0)
x0=b.X; b:Step(dt,I(0,false,false,true)); ok("cooldown blocks",b.DashTimer==0)
-- air dash once
b=at(160); b:Step(dt,I(0,true,true)); for i=1,10 do b:Step(dt,I(0,false,true)) end b:Step(dt,I(0,false,false,true)); ok("air dash",b.State=="Dash" and b.AirDashesLeft==0)
for i=1,8 do b:Step(dt,I()) end ok("dash holds height",b.VelocityY==0) 
-- one way platform at 520..720 h110
b=at(620); for i=1,60 do b:Step(dt,I(0,i==1,true)) end ok("one-way land",b.Grounded and b.Y+b.H==930,b.Y+b.H)
-- coyote
b=at(1490); while b.Grounded do b:Step(dt,I(1)) end b:Step(dt,I(1)) b:Step(dt,I(1,true,true)); ok("coyote",b.VelocityY<-700)
-- jump buffer
b=at(160); b:Step(dt,I(0,true,true)); local jumps=0; for i=1,70 do local v=b.VelocityY; b:Step(dt,I(0,i==39,true)); if v>=0 and b.VelocityY<-500 then jumps+=1 end end ok("buffer",jumps==1,jumps)
-- pit respawn
b=at(1450); for i=1,200 do b:Step(dt,I(b.Respawns==0 and 1 or 0)) end ok("pit respawn",b.Respawns==1 and b.X+18==1400 and b.Grounded,b.X+18)
for _,c in Map.Checkpoints do local q=at(c.X,c.Y); for i=1,5 do q:Step(dt,I()) end ok("checkpoint "..c.X,q.Grounded and q.Y+q.H==1040) end
-- dash off a ledge keeps coyote sane
b=at(1470); b:Step(dt,I(1,false,false,true)); for i=1,14 do b:Step(dt,I(1)) end ok("dash off ledge",not b.Grounded and b.Y<1040-60+60)
-- simple bot: finish map without dash
local function bot(useDash) local b=at(160) local stuck,t=0,0
 while b.X<4700 and t<60*60 do t+=1
  local ahead=b.X+b.W+8; local wall,floor=false,false
  for _,s in Map.Solids do do if s.Kind=="Solid" and Collision.Overlaps(ahead,b.Y,20,b.H-1,s.X,s.Y,s.W,s.H) then wall=true end
    if Collision.Overlaps(b.X+b.W-14,b.Y+b.H,14,30,s.X,s.Y,s.W,s.H) then floor=true end end end
  b:Step(dt,I(1,b.Grounded and (wall or (not floor and b.Y+b.H==1040)),true)) end return b.X>=4700,b.Respawns,t/60 end
local d,r,t=bot(); ok("bot clears map, no deaths",d and r==0,r,t)
-- fuzz: never inside a solid
math.randomseed(1); b=at(160); local bad=0; local mv=1
for i=1,400000 do if i%40==0 then mv=math.random(-1,1) if math.random()<.3 then mv=1 end end
 b:Step(dt,I(mv,math.random()<.05,math.random()<.8,math.random()<.03))
 for _,s in Map.Solids do if s.Kind=="Solid" and Collision.Overlaps(b.X+.01,b.Y+.01,b.W-.02,b.H-.02,s.X,s.Y,s.W,s.H) then bad+=1 end end end
ok("fuzz 400k steps",bad==0,bad)
finish()