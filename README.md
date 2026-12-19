# FARIDA BRIDAL

Website MUA Bridal profesional dengan panel client publik dan panel admin,
berjalan Rp0 di Cloudflare Workers + D1.

- Live: https://bridal.rafarah.my.id
- Worker: `farida-bridal` · D1: `farida-bridal-db`
- Kredit: bymatt

## Fitur

Panel client: portofolio, Signature Looks, before–after, paket, kalkulator
estimasi, cek tanggal, tahan tanggal 24 jam, booking dengan kode, portal
status, Kuis Signature Look, Bridal Circle, kode referral, trial credit,
dan tombol WhatsApp kontekstual ke owner.

Panel admin: dashboard, Lead CRM dengan follow-up H+1/H+7, booking/DP,
hold, kalender blokir tanggal, kelola konten dan referral, upload foto,
pengaturan WhatsApp/Instagram/area/harga, panduan link bio/QR, checklist
kesiapan launching, dan upload foto dengan pratinjau instan + progress
champagne + reveal lembut (foto portofolio client: skeleton shimmer,
lazy-load, fade-in, hover zoom pelan; hormati prefers-reduced-motion).

## Setup owner pertama kali

1. Buka https://bridal.rafarah.my.id lalu klik **Admin** (di footer/menu).
2. Buat password admin sendiri (minimal 10 karakter). Tidak ada akun demo;
   setelah setup, pendaftaran admin tertutup.
3. Di **Pengaturan**, isi nomor WhatsApp owner, Instagram, dan area layanan.
4. Di **Konten**, ganti harga contoh, foto contoh, dan testimoni contoh
   dengan data asli.

## Pengembangan

```bash
npm run check   # sintaks + build dist/worker.js
npm test        # uji API worker dengan mock D1
```

Sumber: `public/` (HTML/CSS/JS), `src/worker.js` (API + keamanan),
`scripts/build.mjs` membundel aset ke `dist/worker.js` untuk deploy.
Foto admin disimpan terkompresi (maks ~800 KB) di D1 karena R2 belum aktif.
