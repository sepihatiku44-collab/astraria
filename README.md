# Aetheria Online

Prototaip awal MMORPG fantasi chibi 2D/2.5D untuk pelayar web, di komputer dan telefon. Rancangan penuh
ada dalam [GAME_DESIGN.md](GAME_DESIGN.md). Anda boleh bermain **seorang diri tanpa pelayan** (tidak
disimpan), atau **bersama pemain lain** di <https://aetheria-online-yv4p.onrender.com>. Itu pelayan ujian
percuma: selepas 15 minit tanpa pemain ia tidur, dan perlu kira-kira 1 minit untuk bangun.

## Pasang dan jalankan

Perlu [Node.js](https://nodejs.org) 22.12 atau lebih baharu. Tiada akaun, kunci atau pangkalan data
diperlukan.

```sh
npm install
npm run dev:web
```

Buka <http://localhost:5173>. Untuk telefon pada Wi-Fi yang sama, buka alamat "Network" yang ditunjukkan
di terminal.

### Bermain bersama di komputer sendiri

```sh
cp .env.example .env
npm run dev          # halaman dan pelayan serentak
```

Buka halaman dalam dua tetingkap, pilih **Play online** dan masuk dengan dua nama berbeza. Tanpa
`SUPABASE_URL`, mana-mana nama ialah akaun ujian. Tanpa `DATABASE_URL`, watak hilang apabila pelayan
dihentikan. Untuk akaun sebenar, baca [docs/online.md](docs/online.md).

Versi akhir seperti yang akan diterbitkan:

```sh
npm run build
npm run preview -w @aetheria/web   # http://localhost:4173
```

## Kawalan

|            | Komputer             | Telefon                           |
| ---------- | -------------------- | --------------------------------- |
| Berjalan   | WASD atau anak panah | Seret di sebelah kiri skrin       |
| Serang     | Space atau J         | Butang besar, boleh tahan         |
| Dash       | Shift atau H         | Butang angin hijau                |
| Lima skill | 1 hingga 5           | Lima butang bulat                 |
| Bercakap   | E atau F             | Butang kuning, apabila berdekatan |
| Minum teh  | Q atau R             | Butang cawan                      |
| Beg        | B atau V             | Butang beg                        |
| Gear       | C atau O             | Butang baju                       |
| Berbual    | Enter                | Butang gelembung                  |
| Berhenti   | Esc                  | Butang berhenti                   |

Semua kekunci komputer boleh ditukar dalam Settings.

## Apa yang sudah ada

- Skrin tajuk, tetapan (bunyi, gambar, kekunci), menu berhenti
- Satu bandar kecil, Sunhaven Port, dengan laut, jeti, pokok dan Lumen Well
- Tiga belas Calling (kelas), setiap satu dengan lima skill, serangan biasa, dash, pakaian, VFX dan bunyi sendiri:
  - **Squire**, pedang dan perisai: Crescent Strike, Shield Bash, Bulwark, Dawn Rally, Lumen Nova
  - **Acolyte**, cahaya dan penyembuh: Lumen Bolt, Mending Bloom, Thorn Garden, Sanctuary Pulse, Dawnfall
  - **Scout**, pemanah pantas: Piercing Shot, Feather Fan, Snare Trap, Falcon Eye, Falcon Rain
  - **Apprentice**, ahli sihir: Ember Orb, Arc Lightning, Frost Ring, Star Veil, Falling Star
  - **Swiftblade**, pendekar pedang: Skimming Cut, Three Swallows, Crosswind, Still Water, Hundred Wings
  - **Banneret**, kesatria pedang besar: Oath Cleave, Millwheel, Falling Gate, Unbowed, Last Verdict
  - **Twinfang**, dua bilah: Fang Flurry, Cross Rend, Whirling Fangs, Wild Tempo, Dance of Embers
  - **Duskblade**, pembunuh senyap: Thrown Thorns, Behind You, Dusk Mist, Veil of Dusk, Last Light
  - **Stillfist**, tangan kosong: Stonebreaker, Willow Kicks, Still Breath, Temple Bell, Thousand Palms
  - **Starsage**, ahli sihir bintang: Three Comets, Deep Well, Thunderhead, Star Chart, Nine Stars
  - **Dawnkeeper**, penjaga rakan: Halo Toss, Feather Ward, Morning Hymn, Telling Light, Second Morning
  - **Wellcaller**, pemanggil roh air: Droplings, Drum Toad, Moonwell, Overflow, Tidewhale
  - **Beastfriend**, sahabat haiwan: Fetch!, Hedgehog Roll, Honey Treat, Kites Above, Wild Heart
- Pembantu yang melawan sendiri: roh air Wellcaller datang apabila dipanggil dan pergi selepas seketika; Bramble,
  rubah Beastfriend, sentiasa ikut dan menjadi besar dengan skill terakhir
- Setiap pukulan ada bintang kontak, serpihan, asap berwarna yang menyejuk dan tanah yang menyala sekejap
- Serangan jauh mencari sasaran terdekat sendiri, dan mengikut arah yang ditekan
- Berjalan 8 arah, perlanggaran, kamera yang mengikut
- Dash membatalkan serangan sendiri dan tidak boleh dipukul semasa bergerak
- Padang pertama, Clovermeadow, di sebalik pagar timur: kincir angin, tasik, batu lama
- Dua raksasa. Puddle Puff memberi amaran bulatan lalu melompat. Mossback Boar memberi amaran lorong
  merah lalu merempuh lurus
- Dua quest daripada Pella. Yang pertama membuka pagar, yang kedua memberi Clover Charm
- HP, tewas dan bangun semula (kemajuan kekal), EXP dan level sehingga 15
- Syiling dan barang yang jatuh daripada raksasa, beg 20 petak, Clover Tea yang memulihkan HP
- Gear berlapis: 9 slot, 75 barang yang boleh dicuba dan satu yang mesti diperoleh. Semua rupa boleh
  dicuba dengan percuma
- Gear yang ada **kekuatan**: raksasa meninggalkan peti kecil dengan gear Common, Uncommon, Rare, Epic atau
  Legendary. Ia menambah serangan, pertahanan, HP dan peluang kritikal. Kekuatan dan rupa dipilih berasingan.
  Peluang ditunjukkan dalam permainan, dan gear yang sama bertukar menjadi syiling
- Empat set dengan aura sendiri: Tidewarden, Dawnfeather, Emberwyrm dan Moonwhisper
- Komputer, telefon landscape dan telefon menegak

Dengan pelayan permainan:

- Akaun, sehingga tiga watak setiap akaun, dan nama yang tidak boleh sama
- Cipta watak: 4 muka, 6 rambut, 9 warna rambut, 6 warna kulit, 8 warna mata
- Nampak pemain lain berjalan, melawan dan memakai gear, dengan nama di atas kepala
- Pelayan yang menentukan pukulan, damage, EXP, syiling dan barang. EXP dikongsi antara yang membantu
- Chat pada peta yang sama, dengan had kelajuan, tapisan kata kesat, sekat dan lapor
- Simpanan kemajuan, dan sambung semula ke tempat yang sama apabila talian terputus

## Apa yang belum ada

Semua ini hanya rancangan dalam GAME_DESIGN.md:

- Pengesahan email dan captcha, yang perlu ada sebelum dibuka kepada umum
- Emote, dan alat untuk moderator membaca laporan
- Phase 3 dan seterusnya: attribute, skill tree, boss, crafting, drill, dungeon, party, guild, pasaran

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
- [docs/online.md](docs/online.md): pelayan, akaun, simpanan dan keselamatan
- [docs/asset-pipeline.md](docs/asset-pipeline.md): bagaimana gambar dibuat dan cara menambah gear
- [docs/feature-roadmap.md](docs/feature-roadmap.md): semua sistem yang dirancang, nama dan fasanya
- [docs/test-plan.md](docs/test-plan.md): apa yang diuji dan keputusan terakhir
- [parked/README.md](parked/README.md): kod permainan lama yang disimpan, tidak digunakan
