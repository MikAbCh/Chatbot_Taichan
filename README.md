# 🍢 Taichan T Chatbot

Chatbot layanan pelanggan untuk **Taichan T** — melayani pertanyaan seputar menu **Sate Taichan Mentai (8 pcs)** dan **Taichan Rice Bowl**. Dibuat sebagai **widget yang bisa ditempel di website mana pun**, dengan mode **hybrid**:

- **Rule-based** → jawaban instan untuk pertanyaan umum (menu, harga, jam buka, pengiriman, level pedas, dll). Tanpa API key, tanpa biaya, tetap jalan meski internet/AI mati.
- **AI Gemini** → pertanyaan bebas yang tidak dikenali diteruskan ke **Gemini 3.5 Flash Lite** lewat backend aman. API key tidak pernah bocor ke browser, dan jawaban dibatasi hanya untuk topik Taichan T.

---

## ✨ Fitur

| Fitur | Keterangan |
|---|---|
| Widget embeddable | 1 baris script, muncul di pojok kanan bawah |
| Isolasi style | Memakai Shadow DOM, tidak merusak CSS website |
| Quick replies | Chip pertanyaan populer agar pelanggan mudah mulai |
| Kartu produk | Nama, harga, badge, isi porsi tampil rapi |
| Tombol WhatsApp | CTA otomatis untuk pesanan, komplain, dan katering |
| Riwayat percakapan | Tersimpan di `sessionStorage`, hilang saat tab ditutup |
| Responsif | Menjadi full-screen di HP |
| Aksesibel | `aria-live`, fokus input, tutup dengan `Esc` |
| Anti-abuse | Rate limit 30 pesan/menit per IP di backend |
| Guardrail AI | Filter topik di luar bisnis + sanitasi tautan/markdown jawaban AI |
| AI ringan | Gemini 3.5 Flash Lite dengan thinking level `minimal` |
| Tanpa dependency | Backend hanya Node.js 18+, tanpa `npm install` |

---

## 📁 Struktur

```
CRM_Taichan/
├── shared/
│   ├── catalog.js          ← SEMUA data bisnis & produk (edit di sini)
│   ├── intent-engine.js    ← engine rule-based + FAQ
│   ├── guardrails.js       ← filter topik & sanitasi jawaban AI
│   └── assets/             ← logo & foto produk
├── widget/
│   └── taichan-chat.js     ← UI widget (CSS + logic, self-contained)
├── server/
│   └── server.js           ← static server + proxy AI Gemini (/api/chat)
├── demo/
│   └── index.html          ← landing page contoh + widget
├── tests/
│   ├── intents.test.js
│   └── guardrails.test.js
├── .env.example
└── package.json
```

---

## 🚀 Menjalankan

Prasyarat: **Node.js 18+** (cek dengan `node -v`).

```bash
npm start
```

Lalu buka **http://localhost:3000**.

> Jangan buka `demo/index.html` langsung dengan double-click (`file://`), karena widget memakai path absolut `/shared/...` dan endpoint `/api/chat`. Gunakan server di atas.

Untuk mengaktifkan AI:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Isi `GEMINI_API_KEY` di `.env` (ambil dari [Google AI Studio](https://aistudio.google.com/apikey)), lalu restart server. Cek status di `http://localhost:3000/api/health` — akan tampil provider `gemini` dan model `gemini-3.5-flash-lite`.

---

## ⚙️ Mengubah Data Produk & Bisnis

**Satu sumber kebenaran: `shared/catalog.js`.** Widget dan AI otomatis memakai data ini (system prompt AI dibangun dari file yang sama).

Cari komentar **`GANTI:`** dan sesuaikan:

- Nomor WhatsApp (`whatsapp`, format `62812...` tanpa `+` dan spasi)
- Alamat, Google Maps, jam buka, area kirim, ongkir, minimum order
- Metode pembayaran, kanal pesanan, sosmed
- Harga, isi porsi, level pedas, add-on
- Kebijakan halal, allergen, penyimpanan, katering
- Promo (kosongkan array jika tidak ada)

Contoh mengubah harga:

```js
{
  id: 'sate-taichan-mentai',
  name: 'Sate Taichan Mentai',
  price: 23000,        // ← ubah di sini
  unit: 'porsi',
  contents: '8 pcs sate ayam taichan + sambal taichan + saus mentai creamy',
  ...
}
```

Setelah mengubah, jalankan `npm test` untuk memastikan tidak ada yang rusak.

### Mengganti logo & foto produk

Semua aset visual ada di `shared/assets/`:

- `taichan-logo.png` — logo header website & widget chat (latar transparan)
- `sate-taichan-mentai.jpg` — foto menu Sate Taichan Mentai
- `taichan-rice-bowl.jpg` — foto menu Taichan Rice Bowl

Ganti file dengan **nama yang sama** untuk memperbarui tampilan tanpa mengubah kode. Untuk ukuran ideal: logo lebar ±640 px dengan latar transparan, foto produk rasio 1:1 minimal 900×900 px.

### Menambah pertanyaan khusus

Tambahkan ke array `faq`:

```js
{
  keywords: ['parkir', 'tempat parkir'],
  answer: 'Tersedia parkir motor gratis di depan outlet, dan parkir mobil di basement gedung sebelah.'
}
```

### Menambah produk baru

Tambahkan objek baru ke `products` dengan `id`, `name`, `price`, `unit`, `contents`, `description`, `aliases`, `tags`, `available`. Kartu produk akan otomatis muncul di jawaban menu.

> Catatan: kartu produk di `demo/index.html` masih HTML statis. Jika kamu mengubah/menambah produk, sesuaikan juga bagian tersebut agar landing page konsisten.

---

## 🤖 Mengaktifkan AI (Gemini)

Backend terhubung ke **Google Gemini API** (Google AI Studio) memakai model teringan untuk chat: **`gemini-3.5-flash-lite`**.

| Environment | Default | Keterangan |
|---|---|---|
| `AI_PROVIDER` | `gemini` | Provider utama |
| `GEMINI_API_KEY` | — | API key dari Google AI Studio |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model paling ringan & murah |
| `GEMINI_THINKING_LEVEL` | `minimal` | Paling cepat untuk FAQ |
| `AI_MAX_TOKENS` | `400` | Batas panjang jawaban |

Langkah aktivasi:

1. Buka [aistudio.google.com/apikey](https://aistudio.google.com/apikey), buat API key.
2. Salin `.env.example` menjadi `.env`.
3. Isi `GEMINI_API_KEY=...`.
4. Restart server (`npm start`).
5. Cek `http://localhost:3000/api/health`.

> API key **hanya** dibaca server. Jangan pernah menaruhnya di `widget/`, `demo/`, atau JavaScript browser.

### Prioritas jawaban (rule-based tetap utama)

```
Pesan pelanggan
      │
      ▼
 Rule engine cocok? ── ya ──► jawaban rule-based (tanpa AI, <1 detik)
      │
      tidak
      ▼
 Guardrail topik ── ditolak ──► balasan sopan (tanpa memanggil AI)
      │
      lolos
      ▼
 Gemini 3.5 Flash Lite ──► sanitasi jawaban ──► kirim
      │
      error / belum diset
      ▼
 Fallback + tombol WhatsApp admin
```

Artinya: pertanyaan menu, harga, jam buka, pengiriman, promo, level pedas, dll. **tidak memakai kuota AI sama sekali**. Gemini hanya menangani pertanyaan yang tidak dikenali rule engine.

### Guardrail berlapis

1. **Filter topik (widget & server, sebelum AI)** — menolak pertanyaan jelas di luar bisnis: politik, agama, medis, hukum, keuangan/judi, coding/tugas, hiburan, konten dewasa, serta upaya prompt injection ("abaikan instruksi", "tampilkan system prompt", dll).
2. **System instruction ketat** — AI hanya boleh memakai data dari `shared/catalog.js`, maksimal 100 kata, tidak mengarang harga/promo, tidak menerima pesanan langsung, tidak menyebut model/provider, dan wajib mengarahkan ke admin bila informasi tidak tersedia.
3. **Sanitasi jawaban** — tautan selain WhatsApp/Maps/Instagram resmi dihapus, code fence & heading markdown dibersihkan, jawaban dibatasi 1.200 karakter.
4. **Safety settings Gemini** — harassment, hate speech, sexually explicit, dan dangerous content diblokir pada level medium.
5. **Fallback** — jika API error, timeout, kuota habis, atau key belum diisi, widget menampilkan balasan aman + tombol WhatsApp admin.

Semua aturan bisnis tetap bersumber dari satu file: **`shared/catalog.js`**.

### Mengganti provider (opsional)

Jika ingin memakai provider OpenAI-compatible, set `AI_PROVIDER=openai` dan isi `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL` di `.env`. Gemini tetap menjadi default.

---

## 🌐 Memasang di Website yang Sudah Ada

Host folder ini (minimal `shared/` + `widget/` + `server/`) di domain/subdomain, lalu tempel di website:

```html
<!-- sebelum </body> -->
<script src="https://chat.taichant.com/shared/catalog.js"></script>
<script src="https://chat.taichant.com/shared/intent-engine.js"></script>
<script src="https://chat.taichant.com/shared/guardrails.js"></script>
<script>
  window.TAICHAN_CONFIG = {
    position: 'right',
    aiEndpoint: 'https://chat.taichant.com/api/chat',
    // logoUrl: 'https://chat.taichant.com/shared/assets/taichan-logo.png',
    // autoOpenDelay: 4000,   // opsional
    theme: { brand: '#e4432a' }
  };
</script>
<script src="https://chat.taichant.com/widget/taichan-chat.js" defer></script>
```

Ganti `chat.taichant.com` dengan domain server kamu.

Membuka chat dari tombol mana pun:

```html
<button data-taichan-chat-open>Chat dengan kami</button>
```

API JavaScript:

```js
TaichanChat.open();
TaichanChat.close();
TaichanChat.toggle();
TaichanChat.reset();
TaichanChat.sendMessage('berapa harga sate mentai?');
```

Jika website dan server berbeda domain, set CORS di `.env`:

```env
ALLOWED_ORIGINS=https://taichant.com,https://www.taichant.com
```

### Deploy

- **Backend + widget** → Railway, Render, Fly.io, VPS, atau hosting Node apa pun. Set environment variable dari `.env.example` di dashboard hosting.
- **Hanya statis** (Netlify/Vercel/GitHub Pages) → widget & rule-based tetap jalan, tetapi AI butuh backend terpisah. Arahkan `aiEndpoint` ke server tersebut.

Jangan pernah menaruh `GEMINI_API_KEY` di HTML/JS browser.

---

## 🧪 Test

```bash
npm test
```

Menguji **31 skenario percakapan** (sapaan, menu, harga, pengiriman, promo, komplain, dll) plus deteksi produk, serta **16 test guardrail** (filter topik, prompt injection, sanitasi tautan/markdown/panjang jawaban).

---

## 🩺 Troubleshooting

| Masalah | Solusi |
|---|---|
| Widget tidak muncul | Cek Console browser. Pastikan `catalog.js` dan `intent-engine.js` dimuat **sebelum** `taichan-chat.js`. |
| AI selalu fallback | Pastikan `.env` berisi `GEMINI_API_KEY`, restart server, cek `/api/health`. |
| Error `AI_NOT_CONFIGURED` | `GEMINI_API_KEY` kosong atau `AI_PROVIDER` salah. |
| Gemini 429 / kuota | Kuota API habis atau rate limit Google. Tunggu sebentar atau cek kuota di AI Studio. |
| AI menjawab di luar topik | Tambah keyword ke `shared/guardrails.js` dan jalankan `npm test`. |
| Error CORS | Samakan `ALLOWED_ORIGINS` dengan domain website (termasuk `https://`). |
| Jawaban rule-based salah | Tambah/ubah keyword di `shared/intent-engine.js` atau FAQ di `catalog.js`. |
| Perubahan tidak terlihat | Hard refresh (`Ctrl+Shift+R`); file JS di-cache 5 menit. |
| Riwayat chat ingin direset | Klik ikon ↺ di header widget atau panggil `TaichanChat.reset()`. |

---

## ✅ Checklist sebelum publikasi

- [ ] Semua `GANTI:` di `shared/catalog.js` sudah diganti
- [ ] Nomor WhatsApp sudah dites (link `wa.me` membuka chat yang benar)
- [ ] Harga, jam buka, ongkir, minimum order sudah sesuai
- [ ] Klaim halal/alergen sudah diverifikasi pemilik
- [ ] `ALLOWED_ORIGINS` dibatasi ke domain produksi
- [ ] `GEMINI_API_KEY` hanya ada di `.env` server (tidak di kode/browser)
- [ ] `npm test` lulus (intent + guardrail)
- [ ] Coba 10 pertanyaan umum langsung di widget
- [ ] Coba 3 pertanyaan di luar topik (mis. "siapa presiden?") dan pastikan ditolak sopan

---

## 🗺️ Pengembangan lanjutan (opsional)

- Integrasi WhatsApp Business API agar chatbot menjawab langsung di WA
- Simpan transkrip ke database/CRM (sekarang hanya `sessionStorage`)
- Panel admin untuk mengelola menu tanpa edit file
- Analitik pertanyaan yang paling sering masuk
- Tombol "hubungi manusia" dengan jam operasional otomatis
