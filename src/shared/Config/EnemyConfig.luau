--!strict
-- EnemyConfig: enemy stats and behaviour numbers.

export type Enemy = {
	Name: string,
	Sprite: string, -- key in ArtConfig.Sprites
	Color: Color3,
	Width: number,
	Height: number,
	HP: number,
	ATK: number,
	DEF: number,
	PatrolSpeed: number,
	ChaseSpeed: number,
	PatrolDistance: number, -- walks this far from its spawn point
	AggroRange: number, -- starts chasing inside this distance
	AggroHeight: number,
	AttackRange: number, -- gap to the player before it attacks
	StrikeWidth: number, -- attack box in front of the enemy
	WindupTime: number, -- warning before the hit: time to dodge
	StrikeTime: number,
	RecoverTime: number, -- rest after attacking: time to punish
	StaggerTime: number,
	StaggerCooldown: number, -- stops the player from stunning it forever
	Knockback: number,
	RespawnTime: number,
}

local EnemyConfig: { [string]: Enemy } = {
	InkImp = {
		Name = "Ink Imp",
		Sprite = "InkImp",
		Color = Color3.fromRGB(120, 84, 190),
		Width = 44, Height = 48,
		HP = 220, ATK = 34, DEF = 10,
		PatrolSpeed = 60, ChaseSpeed = 150,
		PatrolDistance = 110, AggroRange = 380, AggroHeight = 140,
		AttackRange = 34, StrikeWidth = 66,
		WindupTime = 0.55, StrikeTime = 0.12, RecoverTime = 0.8,
		StaggerTime = 0.25, StaggerCooldown = 1.6,
		Knockback = 300, RespawnTime = 4,
	},
}

return EnemyConfig
