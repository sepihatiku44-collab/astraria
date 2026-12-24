--!strict
-- SkillConfig: numbers for every attack and skill.
-- Kind "Melee"      : box in front of the hero.
-- Kind "Area"       : box centred on the hero.
-- Kind "Projectile" : a box that flies forward and stops at the first enemy or wall.

export type Skill = {
	Name: string,
	Kind: string,
	Cooldown: number, -- seconds
	Windup: number, -- seconds before the first hit
	Multipliers: { number }, -- damage = ATK x this. More than one = a combo
	Hits: number, -- how many times it hits
	HitInterval: number, -- seconds between hits
	Width: number, -- hitbox size
	Height: number,
	Knockback: number,
	EnergyGain: number, -- energy for each hit that lands
	EnergyCost: number,
	Speed: number?, -- projectile only
	Range: number?, -- projectile only
	Color: Color3, -- placeholder effect colour
	Clips: { string }, -- hero animations, used in turn
	Effect: string?, -- key in ArtConfig.Sprites
	EffectOnce: boolean?, -- play the effect once instead of on every hit
	EffectY: number?, -- moves the effect up (negative) or down
}

local SkillConfig: { [string]: Skill } = {
	TomaCombo = {
		Name = "Lantern Combo", Kind = "Melee",
		Cooldown = 0.34, Windup = 0.05, Multipliers = { 1, 1, 1.5 },
		Hits = 1, HitInterval = 0, Width = 84, Height = 70,
		Knockback = 120, EnergyGain = 5, EnergyCost = 0,
		Color = Color3.fromRGB(255, 226, 160),
		Clips = { "AttackA", "AttackB" }, -- the swing is part of the hero picture
	},
	EmberCleave = {
		Name = "Ember Cleave", Kind = "Melee",
		Cooldown = 4, Windup = 0.12, Multipliers = { 2.2 },
		Hits = 1, HitInterval = 0, Width = 140, Height = 96,
		Knockback = 360, EnergyGain = 10, EnergyCost = 0,
		Color = Color3.fromRGB(255, 140, 70),
		Clips = { "AttackA" }, Effect = "Slash",
	},
	FlyingLantern = {
		Name = "Flying Lantern", Kind = "Projectile",
		Cooldown = 6, Windup = 0, Multipliers = { 1.8 },
		Hits = 1, HitInterval = 0, Width = 34, Height = 34,
		Knockback = 200, EnergyGain = 10, EnergyCost = 0,
		Speed = 620, Range = 560,
		Color = Color3.fromRGB(255, 196, 96),
		Clips = { "AttackB" }, Effect = "Lantern",
	},
	WickBurst = {
		Name = "Wick Burst", Kind = "Area",
		Cooldown = 9, Windup = 0.15, Multipliers = { 0.9 },
		Hits = 3, HitInterval = 0.18, Width = 240, Height = 150,
		Knockback = 90, EnergyGain = 5, EnergyCost = 0,
		Color = Color3.fromRGB(255, 110, 90),
		Clips = { "Cast" }, Effect = "Burst",
	},
	ThousandLanterns = {
		Name = "Thousand Lanterns", Kind = "Area",
		Cooldown = 1, Windup = 0.3, Multipliers = { 1.1 },
		Hits = 6, HitInterval = 0.15, Width = 620, Height = 320,
		Knockback = 60, EnergyGain = 0, EnergyCost = 100,
		Color = Color3.fromRGB(255, 214, 120),
		Clips = { "Cast" }, Effect = "Thousand", EffectOnce = true, EffectY = -124,
	},
}

return SkillConfig
