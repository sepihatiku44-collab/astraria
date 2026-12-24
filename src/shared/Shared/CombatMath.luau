--!strict
-- CombatMath: damage formula and hitboxes. Only maths, no Roblox objects.

local CombatConfig = require(script.Parent.Parent.Config.CombatConfig)

local CombatMath = {}

-- spread is a random number from -1 to 1.
-- DEF 100 halves the damage. DEF can never block everything.
function CombatMath.GetDamage(attack: number, multiplier: number, defense: number, spread: number): number
	local damage = attack * multiplier * 100 / (100 + defense)
	damage *= 1 + spread * CombatConfig.DamageSpread
	return math.max(1, math.floor(damage + 0.5))
end

-- Returns the hitbox (x, y, w, h) of a skill used by a body at (x, y).
function CombatMath.GetHitbox(
	skill: { Kind: string, Width: number, Height: number },
	x: number, y: number, w: number, h: number, facing: number
): (number, number, number, number)
	local boxY = y + h / 2 - skill.Height / 2
	if skill.Kind == "Area" then
		return x + w / 2 - skill.Width / 2, boxY, skill.Width, skill.Height
	end
	-- Melee and Projectile start in the middle of the body, so close enemies are hit too
	local middle = x + w / 2
	return if facing > 0 then middle else middle - skill.Width, boxY, skill.Width, skill.Height
end

return CombatMath
