# Astraria Realms Online

Game 2D side-scrolling pixel art, Action MMORPG, untuk **web browser** dan **telefon (landscape)**.

**Status: Phase 2, boleh dimain offline.** Yang ada sekarang: satu map (Sunleaf Meadow), lima watak
dengan combo, skill dan ultimate sendiri, satu musuh (Mossling), double jump, bunyi dan muzik, tetapan,
kawalan papan kekunci dan sentuh. Login, simpan kemajuan, level, item dan multiplayer **belum ada**.
Rancangan penuh ada dalam [GAME_DESIGN.md](GAME_DESIGN.md), dan kemajuan dalam
[docs/roadmap.md](docs/roadmap.md).

## Mula

Perlu [Node.js](https://nodejs.org) 22.12 atau lebih baru.

```bash
npm ci
npm run dev
```

- Game: <http://localhost:5173>
- Server: <http://localhost:2567/health> (belum digunakan oleh game)

Nak cuba di telefon? Sambung ke Wi-Fi yang sama dengan komputer, kemudian buka alamat "Network" yang
dipaparkan dalam terminal.

## Kawalan

| Aksi                | Komputer                        | Telefon (landscape)                |
| ------------------- | ------------------------------- | ---------------------------------- |
| Gerak               | **A / D** atau **← →**          | Seret ibu jari di sebelah kiri     |
| Lompat              | **Space** (tahan: lebih tinggi) | Butang anak panah                  |
| Double jump         | **Space** sekali lagi di udara  | Butang anak panah sekali lagi      |
| Turun dari platform | **S + Space**                   | Seret ke bawah + butang anak panah |
| Serang (combo 3x)   | **J**                           | Butang paling besar                |
| Skill               | **1** atau **K**                | Butang kecil                       |
| Ultimate            | **2** atau **L**                | Butang berbingkai emas             |
| Pause               | **Esc**                         | Butang pause                       |

Kekunci dan saiz butang boleh diubah dalam **Settings**. Pilih watak di skrin tajuk:

| Watak        | Gaya                                | Skill          | Ultimate             |
| ------------ | ----------------------------------- | -------------- | -------------------- |
| Vanguard     | Pedang dan kilat, jarak dekat       | Cleave         | Stormfall Verdict    |
| Arcanist     | Sihir ais dan meteor, jarak jauh    | Frost Ring     | Starfall Cataclysm   |
| Blade Dancer | Pantas, banyak tetakan              | Twin Fang      | Thousand Petal Waltz |
| Ranger       | Panah angin, jarak jauh             | Piercing Arrow | Spirit Falcon        |
| Bloom Priest | Cahaya yang menyerang dan menyembuh | Radiant Pulse  | Lotus Sanctuary      |

Tambah `#debug` di hujung alamat untuk melihat FPS, posisi dan kawasan serangan.

## Arahan

| Arahan             | Kegunaan                                                      |
| ------------------ | ------------------------------------------------------------- |
| `npm run dev`      | Jalankan game dan server semasa membuat kerja                 |
| `npm run check`    | Semua semakan: secrets, format, lint, TypeScript, test, build |
| `npm test`         | Unit test sahaja                                              |
| `npm run build`    | Production build ke `apps/web/dist` dan `apps/server/dist`    |
| `npm run test:e2e` | Test dalam browser: desktop dan telefon. Perlu `build` dahulu |
| `npm run format`   | Kemaskan format kod                                           |
| `npm run measure`  | Ukur FPS setiap ultimate. Perlu `build` dahulu                |

Kali pertama guna `test:e2e` atau `measure` di komputer sendiri: `npx playwright install chromium`.
Arahan untuk membina semula gambar dan bunyi ada dalam [docs/content-pipeline.md](docs/content-pipeline.md).

## Environment variables

Tak perlu apa-apa untuk mula. Kalau nak ubah, salin `.env.example` jadi `.env`.

| Nama              | Asal                    | Kegunaan                                           |
| ----------------- | ----------------------- | -------------------------------------------------- |
| `NODE_ENV`        | `development`           | `production` bila server sebenar                   |
| `HOST`            | `0.0.0.0`               | Alamat yang server dengar                          |
| `PORT`            | `2567`                  | Port server                                        |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Laman web yang dibenarkan guna server (pisah koma) |

Jangan commit `.env`. Jangan letak secret dalam nama yang bermula dengan `VITE_`, sebab semua orang
boleh membacanya dalam browser.

## Database

Belum ada. Migration akan disimpan dalam `supabase/migrations` mulai Phase 3.

## Deploy

Belum di-deploy di mana-mana. Bila sampai masanya, ada dua bahagian yang berasingan:

1. **Game**: fail statik `apps/web/dist`, di mana-mana static hosting dengan HTTPS.
2. **Server**: `npm run build`, kemudian `npm start -w @astraria/server` di hosting Node.js yang
   sentiasa hidup dan menyokong WebSocket. Letak HTTPS di depannya dan set `ALLOWED_ORIGINS`.

## Struktur

```text
apps/web            Game dalam browser (React + Phaser)
apps/server         Server realtime (Colyseus), asas sahaja
packages/shared     Jenis data dan semakan mesej
packages/game-rules Peraturan game tanpa grafik (gerakan, combat, musuh)
packages/content    Map, kelas, skill, efek, musuh dan senarai gambar
assets-source       Kod yang melukis gambar dan membuat bunyi
docs                Dokumen teknikal (English)
tests               Test browser dan test content
legacy-roblox       Versi Roblox yang lama, tak diubah dan tak digunakan oleh versi web
```
