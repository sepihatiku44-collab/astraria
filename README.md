# Astraria Realms Online

Game 2D side-scrolling pixel art, Action MMORPG, untuk **web browser** dan **telefon (landscape)**.

**Status: Phase 1, boleh dimain offline.** Yang ada sekarang: satu map (Sunleaf Meadow), watak Vanguard
dengan combo tiga pukulan dan skill Cleave, satu musuh (Mossling), HP/MP, damage, kalah dan respawn,
HUD, kawalan papan kekunci dan sentuh. Login, simpan kemajuan, bunyi dan multiplayer **belum ada**.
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

| Aksi                 | Komputer                        | Telefon (landscape)                |
| -------------------- | ------------------------------- | ---------------------------------- |
| Gerak                | **A / D** atau **← →**          | Seret ibu jari di sebelah kiri     |
| Lompat               | **Space** (tahan: lebih tinggi) | Butang anak panah                  |
| Turun dari platform  | **S + Space**                   | Seret ke bawah + butang anak panah |
| Serang (combo 3x)    | **J**                           | Butang pedang besar                |
| Skill Cleave (20 MP) | **1**                           | Butang pusingan                    |
| Pause                | **Esc**                         | Butang pause                       |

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

Kali pertama guna `test:e2e` di komputer sendiri: `npx playwright install chromium`.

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
packages/content    Map, kelas, skill, musuh dan senarai gambar
assets-source       Sumber pixel art
docs                Dokumen teknikal (English)
tests               Test browser dan test content
legacy-roblox       Versi Roblox yang lama, tak diubah dan tak digunakan oleh versi web
```
