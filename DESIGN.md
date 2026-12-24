# Astraria: reka bentuk dan keputusan

## Prinsip

- Server tentukan damage, ganjaran, summon, currency dan level.
- Semua nombor balance duduk dalam `src/shared/Config`.
- Semua hero, boss, nama dan art mesti original.
- Gems hanya dari main. Tiada pembelian Robux.

## Phase

| Phase | Isi | Status |
|---|---|---|
| 1 | Gerak, lompat, dash, kamera, satu map | Siap, belum diuji dalam Studio |
| 2 | Satu hero, serangan, skill, satu musuh | Siap, belum diuji dalam Studio |
| 3 | Team 4 hero, tukar hero, wave, boss | Belum |
| 4 | Save, level, currency, ganjaran | Belum |
| 5 | HUD dan menu penuh | Belum |
| 6 | Summon, upgrade, gear | Belum |
| 7 | Quest, shop, event naga ais | Belum |
| 8 | Party, guild, balancing, polish | Belum |

## Hero pertama: Toma, Lantern Keeper (Fighter)

HP 300, ATK 40, DEF 20, SPD 100.

| Slot | Skill | Kesan |
|---|---|---|
| Klik | Lantern Combo | 3 pukulan, yang ketiga 1.5x |
| Z | Ember Cleave | Tebasan besar, tolak musuh jauh |
| X | Flying Lantern | Tembakan lurus ke depan |
| C | Wick Burst | 3 hit di sekeliling hero |
| V | Thousand Lanterns | 6 hit kawasan luas, perlu 100% energy |

## Pixel art

- Satu pixel art = 2 unit game. Jangan campur saiz pixel.
- Semua gambar guna warna dalam `art/palette.px.js`.
- Bayang warna sejuk, cahaya warna panas dari tanglung.
- Setiap hero perlu klip: Idle, Run, Jump, Fall, Dash, AttackA, AttackB, Cast, Hurt, Dead.

## Keputusan event (Phase 7)

- Jadi **event musim sejuk**, bukan terikat pada 25 Disember.
- Normal: 1,500 gems untuk kemenangan pertama setiap hari, kemudian 50 gems.
- Weapon event (drop 0.5%) juga dijual di Candy Shop. Harga ditetapkan dalam Phase 7.
- Sebab: 140 kemenangan dalam 14 hari akan bagi 210,000 gems, dan hanya 50% pemain dapat weapon.

## Had yang diketahui

- Pemain lain belum nampak satu sama lain (co-op dalam Phase 8).
- Server semak kelajuan, dinding dan terbang, tapi tak semak setiap lompatan. Pemain yang cheat masih boleh terapung kurang 3 saat.
