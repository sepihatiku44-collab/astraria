--!strict
-- Collision: AABB (axis-aligned box) collision helpers. No Roblox objects used here.

export type Solid = { X: number, Y: number, W: number, H: number, Kind: string }

local Collision = {}

function Collision.Overlaps(
	ax: number, ay: number, aw: number, ah: number,
	bx: number, by: number, bw: number, bh: number
): boolean
	return ax < bx + bw and ax + aw > bx and ay < by + bh and ay + ah > by
end

-- Moves a box sideways. Returns the new X and whether it hit a wall.
function Collision.MoveX(
	x: number, y: number, w: number, h: number, deltaX: number, solids: { Solid }
): (number, boolean)
	local newX = x + deltaX
	local hit = false
	for _, solid in solids do
		if solid.Kind == "Solid"
			and Collision.Overlaps(newX, y, w, h, solid.X, solid.Y, solid.W, solid.H)
		then
			if deltaX > 0 then
				newX = solid.X - w
				hit = true
			elseif deltaX < 0 then
				newX = solid.X + solid.W
				hit = true
			end
		end
	end
	return newX, hit
end

-- Moves a box up or down. Returns the new Y, whether it landed, and whether it hit a ceiling.
function Collision.MoveY(
	x: number, y: number, w: number, h: number, deltaY: number, solids: { Solid }
): (number, boolean, boolean)
	local newY = y + deltaY
	local landed, hitCeiling = false, false
	for _, solid in solids do
		if Collision.Overlaps(x, newY, w, h, solid.X, solid.Y, solid.W, solid.H) then
			if solid.Kind == "Solid" then
				if deltaY > 0 then
					newY = solid.Y - h
					landed = true
				elseif deltaY < 0 then
					newY = solid.Y + solid.H
					hitCeiling = true
				end
			elseif deltaY > 0 and y + h <= solid.Y + 0.01 then
				-- OneWay: only lands if the feet were above the platform before moving
				newY = solid.Y - h
				landed = true
			end
		end
	end
	return newY, landed, hitCeiling
end

return Collision
