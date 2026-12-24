# Astraria

Game action RPG 2D pandangan sisi untuk Roblox (PC dan mobile), ditulis dalam Luau.

Status: **Phase 2 daripada 8** (satu hero, serangan, skill, satu jenis musuh). Hero, musuh dan map guna pixel art original.

## Cara main

1. Download `Astraria.rbxlx`.
2. Roblox Studio > **File > Open from File**.
3. Tekan **Play (F5)**.

| Butang | Fungsi |
|---|---|
| A / D | Gerak |
| Space | Lompat |
| Shift | Dash (kebal sekejap) |
| Klik kiri | Serang (boleh tahan) |
| Z / X / C | Skill |
| V | Ultimate (perlu 100% energy) |

Di telefon, butang sentuh keluar sendiri.

## Pasang pixel art dalam Roblox

Game tunjuk kotak warna sampai dua gambar ni diupload:

1. Upload `art/Characters.png` dan `art/Scenery.png` melalui **Asset Manager** dalam Roblox Studio.
2. Copy ID setiap **Image**.
3. Buka `ReplicatedStorage > Astraria > Config > AssetConfig` dan isi:

```lua
Characters = "rbxassetid://ID_CHARACTERS",
Scenery = "rbxassetid://ID_SCENERY",
```

Gambar mungkin lambat keluar sementara Roblox semak.

## Isi repo

| Lokasi | Isi |
|---|---|
| `src/shared` | ReplicatedStorage: config dan kod kongsi |
| `src/server` | ServerScriptService: damage, musuh, semakan anti-cheat |
| `src/client` | StarterPlayerScripts: input, kamera, gambar, HUD |
| `Astraria-Scripts.md` | Semua skrip dengan lokasi, untuk copy-paste |
| `DESIGN.md` | Reka bentuk dan keputusan |
| `art` | Pixel art sebagai kod, dan dua sprite sheet |
| `tests` | Test automatik |

## Untuk developer

- Build: `rojo build default.project.json -o Astraria.rbxlx`
- Test: `python3 tests/run.py path/to/luau`
- Art: `python3 art/build.py path/to/claude-pxl` ([claude-pxl](https://github.com/crsolver/claude-pxl), lesen MIT)

Test guna Roblox API tiruan. Ia tak ganti ujian sebenar dalam Studio.

## Preview dalam browser

`python3 preview/build.py out.html` bina satu page yang jalankan skrip sebenar dalam browser, guna Luau (WebAssembly) dan Roblox API tiruan. Bagus untuk cuba cepat, tapi rasa dalam Roblox boleh berbeza.
