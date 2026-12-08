/**
 * KATALOG TAICHAN T
 * ------------------------------------------------------------------
 * SEMUA data bisnis ada di file ini. Cukup edit bagian di bawah lalu
 * simpan — widget dan AI backend otomatis memakai data terbaru.
 *
 * Tanda "GANTI:" menandai data contoh yang WAJIB kamu sesuaikan
 * sebelum website dipublikasikan.
 * ------------------------------------------------------------------
 */
(function (root, factory) {
  var catalog = factory();
  if (typeof module === 'object' && module.exports) module.exports = catalog;
  else root.TaichanCatalog = catalog;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    business: {
      name: 'Taichan T',
      tagline: 'Sate taichan & rice bowl dengan sambal mentai',
      // GANTI: nomor WhatsApp format internasional tanpa tanda + dan tanpa spasi
      whatsapp: '6281234567890',
      whatsappDisplay: '+62 812-3456-7890',
      instagram: '@taichant', // GANTI
      // GANTI: alamat lengkap outlet
      address: 'Jl. Contoh Raya No. 123, Jakarta Selatan',
      mapsUrl: 'https://maps.google.com/?q=Taichan+T',
      // GANTI: jam operasional
      hours: [
        { day: 'Senin – Jumat', open: '11.00', close: '22.00' },
        { day: 'Sabtu – Minggu', open: '11.00', close: '23.00' }
      ],
      lastOrderNote: 'Last order 30 menit sebelum tutup.',
      // GANTI: kanal pemesanan yang benar-benar aktif
      orderChannels: ['WhatsApp', 'GoFood', 'GrabFood', 'ShopeeFood'],
      // GANTI: metode pembayaran yang tersedia
      payments: ['Tunai (COD)', 'QRIS', 'Transfer bank (BCA/BRI)', 'E-wallet (GoPay, OVO, DANA)'],
      // GANTI: area & biaya pengiriman
      deliveryAreas: [
        'Jakarta Selatan — radius 5 km',
        'Jakarta Pusat & Depok — via Gojek/Grab (ongkir sesuai aplikasi)'
      ],
      deliveryFee: 'Mulai Rp 8.000 (mengikuti tarif Gojek/Grab)',
      minOrder: 50000,
      addons: [
        { name: 'Extra sambal taichan', price: 3000 },
        { name: 'Extra saus mentai', price: 6000 },
        { name: 'Extra nasi putih', price: 5000 },
        { name: 'Es teh manis', price: 5000 }
      ]
    },

    products: [
      {
        id: 'sate-taichan-mentai',
        name: 'Sate Taichan Mentai',
        badge: 'Best Seller',
        price: 23000,
        unit: 'porsi',
        contents: '8 pcs sate ayam taichan + sambal taichan + saus mentai creamy',
        description:
          'Sate ayam dibakar fresh saat dipesan, disiram saus mentai gurih, disajikan dengan sambal taichan pedas yang bisa diatur levelnya.',
        spicy: [
          'Level 0 — tanpa sambal / sambal dipisah',
          'Level 1–2 — pedas sedang',
          'Level 3–5 — pedas nampol'
        ],
        aliases: ['sate', 'mentai', 'satay', 'taichan mentai'],
        tags: ['best seller', 'mentai', 'pedas', 'sate'],
        available: true
      },
      {
        id: 'taichan-rice-bowl',
        name: 'Taichan Rice Bowl',
        badge: 'Favorit',
        price: 18000,
        unit: 'porsi',
        contents: 'Nasi putih hangat + 4 pcs sate taichan + sambal taichan + saus mentai (opsional)',
        description:
          'Versi kenyang untuk makan siang: rice bowl dengan sate taichan, sambal, dan saus mentai yang bisa diminta terpisah.',
        spicy: [
          'Level 0 — sambal dipisah',
          'Level 1–2 — pedas sedang',
          'Level 3–5 — pedas nampol'
        ],
        aliases: ['nasi', 'rice bowl', 'ricebowl', 'bowl', 'nasinya'],
        tags: ['favorit', 'rice bowl', 'nasi', 'pedas'],
        available: true
      }
    ],

    // GANTI / TAMBAH sesuai kebijakan outlet
    policies: {
      halal:
        'Ayam dan bahan baku kami berasal dari supplier halal, dan dapur kami tidak mengolah daging babi. Sertifikasi halal resmi sedang dalam proses.',
      allergens: [
        'Saus mentai mengandung mayonnaise (telur) dan produk susu.',
        'Sambal taichan mengandung cabai, bawang putih, dan bawang merah.',
        'Dapur kami juga mengolah kacang dan gluten, sehingga ada kemungkinan jejak allergen.'
      ],
      storage:
        'Paling enak disantap dalam 2 jam setelah diterima. Jika disimpan, simpan di freezer (tahan ±1 bulan) lalu panaskan dengan teflon atau air fryer — hindari microwave agar sate tidak kering.',
      catering:
        'Pesanan acara/katering mulai 30 porsi dan sebaiknya dipesan H-2. Hubungi admin untuk penawaran harga khusus dan menu kustom.'
    },

    // Promo aktif. Kosongkan array jika tidak ada promo.
    promotions: [
      // { title: 'Paket Hemat Berdua', detail: '2 Sate Taichan Mentai + 2 Es Teh = Rp 65.000', validUntil: '31 Des 2026' }
    ],

    // FAQ tambahan di luar pertanyaan yang sudah ditangani engine.
    faq: [
      {
        keywords: ['tanpa sambal', 'sambal dipisah', 'tidak pedas', 'gak pedes', 'level 0'],
        answer:
          'Bisa banget! Semua menu bisa dipesan tanpa sambal atau dengan sambal dipisah. Tulis saja di catatan pesanan: "sambal dipisah / level 0".'
      },
      {
        keywords: ['reseller', 'agen', 'grosir', 'dropship'],
        answer:
          'Kami membuka kerja sama reseller dan pesanan grosir mulai 20 porsi. Info harga khusus bisa ditanyakan langsung ke admin WhatsApp kami.'
      },
      {
        keywords: ['paket hemat', 'paket', 'bundling'],
        answer:
          'Saat ini paket hemat belum tersedia. Kamu bisa kombinasikan Sate Taichan Mentai + Taichan Rice Bowl, dan pantau promo terbaru di Instagram kami.'
      },
      {
        keywords: ['lama pengiriman', 'berapa lama', 'estimasi'],
        answer:
          'Estimasi pengiriman 30–45 menit untuk area radius 5 km, tergantung antrean driver. Pesanan dibuat fresh setelah pembayaran dikonfirmasi.'
      }
    ],

    ai: {
      enabled: true,
      // System prompt tambahan (opsional) untuk mengarahkan gaya jawaban AI.
      extraInstructions:
        'Gunakan sapaan akrab "kak". Jangan pernah mengarang menu, harga, atau promo baru.'
    }
  };
});
