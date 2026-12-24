# Aetheria Online

Prototaip awal MMORPG fantasi chibi 2D/2.5D untuk pelayar web, di komputer dan telefon. Rancangan penuh
ada dalam [GAME_DESIGN.md](GAME_DESIGN.md). Buat masa ini permainan ini **untuk seorang pemain sahaja dan
tidak menyimpan kemajuan**.

## Pasang dan jalankan

Perlu [Node.js](https://nodejs.org) 22.12 atau lebih baharu. Tiada akaun, kunci atau pangkalan data
diperlukan.

```sh
npm install
npm run dev:web
```

Buka <http://localhost:5173>. Untuk telefon pada Wi-Fi yang sama, buka alamat "Network" yang ditunjukkan
di terminal.

Versi akhir seperti yang akan diterbitkan:

```sh
npm run build
npm run preview -w @aetheria/web   # http://localhost:4173
```

## Kawalan

|                 | Komputer             | Telefon                           |
| --------------- | -------------------- | --------------------------------- |
| Berjalan        | WASD atau anak panah | Seret di sebelah kiri skrin       |
| Serang          | Space atau J         | Butang besar, boleh tahan         |
| Crescent Strike | 1 atau K             | Butang kecil                      |
| Bulwark         | 2 atau L             | Butang perisai                    |
| Bercakap        | E atau F             | Butang kuning, apabila berdekatan |
| Gear            | C atau O             | Butang baju                       |
| Berhenti        | Esc                  | Butang berhenti                   |

Semua kekunci komputer boleh ditukar dalam Settings.

## Apa yang sudah ada

- Skrin tajuk, tetapan (bunyi, gambar, kekunci), menu berhenti
- Satu bandar kecil, Sunhaven Port, dengan laut, jeti, pokok dan Lumen Well
- Squire: berjalan 8 arah, perlanggaran, kamera yang mengikut
- Satu serangan biasa dan satu skill, Crescent Strike, dengan VFX dan bunyi
- Satu buff, Bulwark: 8 saat, kurang 40% damage, dengan aura perisai dan kiraan masa
- Satu raksasa, Puddle Puff: nampak pemain, mengejar, memberi amaran di tanah, melompat
- Satu NPC, Pella, dengan dialog
- HP, tewas dan bangun semula
- Gear berlapis: 9 slot, 16 barang yang boleh dicuba. Ia mengubah **rupa sahaja**, belum mengubah kekuatan
- Aura set: muncul apabila ketujuh-tujuh barang Tidewarden dipakai dan kelihatan
- Komputer, telefon landscape dan telefon menegak

## Apa yang belum ada

Semua ini hanya rancangan dalam GAME_DESIGN.md:

- Baki Phase 1: padang Clovermeadow, raksasa kedua, XP, loot, inventori, quest
- Phase 2: akaun, simpanan, pemain lain. Pelayan dalam `apps/server` hanya ada semakan kesihatan
- Phase 3 dan seterusnya: kelas lain, gear dengan stat, crafting, drill, dungeon, party, guild, pasaran

Semua gambar dan bunyi asli dan dibuat oleh kod projek ini, tetapi ditanda "placeholder", bukan seni akhir.

## Semakan

```sh
npm run check      # rahsia, format, lint, TypeScript, ujian unit, build
npm run test:e2e   # ujian dalam pelayar, selepas build
npm run measure    # kelajuan, selepas build
npm run art        # lukis semula semua gambar, hanya jika anda mengubahnya
```

## Dokumen

- [docs/architecture.md](docs/architecture.md): bagaimana kod dibahagikan
- [docs/asset-pipeline.md](docs/asset-pipeline.md): bagaimana gambar dibuat dan cara menambah gear
- [docs/test-plan.md](docs/test-plan.md): apa yang diuji dan keputusan terakhir
- [parked/README.md](parked/README.md): kod permainan lama yang disimpan, tidak digunakan
