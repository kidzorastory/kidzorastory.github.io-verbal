# Kidzora - Learning Kindness

Halaman cerita audio bullying verbal (Indonesia dan Inggris).

## Struktur
- `index.html`  isi halaman (teks, tombol, kartu narator dan Owl)
- `css/style.css`  tampilan
- `js/app.js`  bahasa ID/EN, pemutar audio, pilihan jawaban
- `assets/images/`  logo dan gambar utama
- `assets/audio/`  rekaman narator dan Owl

## Cara memakai
Upload seluruh isi folder ke GitHub (Add file > Upload files), pertahankan struktur foldernya.
Aktifkan GitHub Pages dari Settings > Pages, lalu buka alamat yang diberikan.
Halaman sebaiknya dibuka lewat alamat web (http/https), bukan klik dua kali pada index.html.

## Mengganti audio
Taruh file mp3 baru di `assets/audio/`, lalu ubah daftar `CLIP` di bagian atas `js/app.js`.
Narator bahasa Inggris masih kosong (memakai suara bawaan browser): isi path mp3-nya di `CLIP.narrator.en`.
