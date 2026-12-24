--!strict
-- HeroConfig: hero stats. All heroes are original characters.
-- ATK = damage, DEF = damage reduction, SPD = run speed in percent (100 = normal).

export type Hero = {
	Name: string,
	Title: string,
	Role: string,
	Sprite: string, -- key in ArtConfig.Sprites
	HP: number,
	ATK: number,
	DEF: number,
	SPD: number,
	CritChance: number, -- 0.1 = 10%
	CritMultiplier: number,
	Skills: { [string]: string }, -- slot -> key in SkillConfig
}

local HeroConfig: { [string]: Hero } = {
	Toma = {
		Name = "Toma",
		Title = "Lantern Keeper",
		Role = "Fighter",
		Sprite = "Toma",
		HP = 300,
		ATK = 40,
		DEF = 20,
		SPD = 100,
		CritChance = 0.1,
		CritMultiplier = 1.5,
		Skills = {
			Attack = "TomaCombo",
			Skill1 = "EmberCleave",
			Skill2 = "FlyingLantern",
			Skill3 = "WickBurst",
			Ultimate = "ThousandLanterns",
		},
	},
}

return HeroConfig
