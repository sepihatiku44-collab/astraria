# Astraria

Game action RPG 2D pandangan sisi untuk Roblox (PC dan mobile), ditulis dalam Luau.

Status: **Phase 2 daripada 8** (satu hero, serangan, skill, satu jenis musuh). Art masih kotak placeholder.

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

## Isi repo

| Lokasi | Isi |
|---|---|
| `src/shared` | ReplicatedStorage: config dan kod kongsi |
| `src/server` | ServerScriptService: damage, musuh, semakan anti-cheat |
| `src/client` | StarterPlayerScripts: input, kamera, gambar, HUD |
| `Astraria-Scripts.md` | Semua skrip dengan lokasi, untuk copy-paste |
| `DESIGN.md` | Reka bentuk dan keputusan |
| `tests` | Test automatik |

## Untuk developer

- Build: `rojo build default.project.json -o Astraria.rbxlx`
- Test: `python3 tests/run.py path/to/luau`

Test guna Roblox API tiruan. Ia tak ganti ujian sebenar dalam Studio.

## Preview dalam browser

`python3 preview/build.py out.html` bina satu page yang jalankan skrip sebenar dalam browser, guna Luau (WebAssembly) dan Roblox API tiruan. Bagus untuk cuba cepat, tapi rasa dalam Roblox boleh berbeza.
