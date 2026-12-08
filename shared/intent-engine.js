/**
 * ENGINE INTENT RULE-BASED TAICHAN T
 * ------------------------------------------------------------------
 * Menangani pertanyaan yang paling sering masuk tanpa perlu API AI:
 * menu, harga, jam buka, pengiriman, pembayaran, level pedas, dll.
 *
 * Kalau tidak ada intent yang cocok, respond() mengembalikan null dan
 * widget akan meneruskan pertanyaan ke AI (hybrid mode).
 * ------------------------------------------------------------------
 */
(function (root, factory) {
  var engine = factory();
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else root.TaichanIntentEngine = engine;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------ utils ------------------------------ */

  var SLANG = {
    brp: 'berapa', hrg: 'harga', hrgnya: 'harga', harganya: 'harga', berapaan: 'berapa', brpannya: 'berapa',
    yg: 'yang', dgn: 'dengan', gak: 'tidak', ga: 'tidak', gk: 'tidak', nggak: 'tidak',
    ngga: 'tidak', engga: 'tidak', enggak: 'tidak', tdk: 'tidak', gaada: 'tidak ada',
    makasih: 'terima kasih', mksh: 'terima kasih', thx: 'terima kasih', tengkyu: 'terima kasih',
    pesen: 'pesan', pesenan: 'pesanan', orderan: 'pesanan', ol: 'online',
    wa: 'whatsapp', ig: 'instagram', sosmed: 'media sosial',
    pedes: 'pedas', pedesnya: 'pedas', pedesan: 'pedas',
    klo: 'kalau', kalo: 'kalau', kl: 'kalau', bila: 'kalau',
    sm: 'dengan', aja: 'saja', aj: 'saja', doang: 'saja',
    min: 'admin', adm: 'admin', cs: 'admin',
    anter: 'antar', antri: 'antar', kirimin: 'kirim',
    dmn: 'dimana', dmna: 'dimana', dimana: 'dimana',
    orng: 'orang', org: 'orang',
    pcs: 'pcs', pc: 'pcs', biji: 'pcs', tusukan: 'tusuk',
    hrus: 'harus', hrs: 'harus', bs: 'bisa', bsa: 'bisa',
    sy: 'saya', gw: 'saya', gue: 'saya', aku: 'saya',
    udh: 'sudah', udah: 'sudah', blm: 'belum', blum: 'belum',
    tlg: 'tolong', tolongin: 'tolong', bgt: 'banget', bngt: 'banget',
    enak: 'enak', enaak: 'enak', mantap: 'enak', mantul: 'enak'
  };

  var STOPWORDS = {
    'saya': 1, 'kamu': 1, 'anda': 1, 'mau': 1, 'ingin': 1, 'bisa': 1,
    'apakah': 1, 'ada': 1, 'itu': 1, 'ini': 1, 'yang': 1, 'dan': 1,
    'atau': 1, 'untuk': 1, 'dengan': 1, 'di': 1, 'ke': 1, 'dari': 1,
    'berapa': 1, 'harga': 1, 'dong': 1, 'ya': 1, 'kak': 1, 'min': 1
  };

  function normalize(input) {
    return String(input == null ? '' : input)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean)
      .map(function (token) {
        var t = token.replace(/([a-z])\1{2,}/g, '$1');
        return SLANG[t] || t;
      })
      .join(' ');
  }

  function contains(text, keyword) {
    var k = normalize(keyword);
    if (!k) return false;
    return (' ' + text + ' ').indexOf(' ' + k + ' ') !== -1;
  }

  function money(value) {
    return 'Rp ' + Number(value || 0).toLocaleString('id-ID');
  }

  function waLink(biz, message) {
    var number = String(biz.whatsapp || '').replace(/[^\d]/g, '');
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message || 'Halo kak, saya mau tanya menu Taichan T.');
  }

  function availableProducts(catalog) {
    return (catalog.products || []).filter(function (p) { return p.available !== false; });
  }

  function findProducts(text, catalog) {
    var products = availableProducts(catalog);
    var hits = [];

    products.forEach(function (product) {
      var names = [product.name].concat(product.aliases || []);
      var matched = false;

      names.forEach(function (name) {
        if (contains(text, name)) matched = true;
      });

      if (!matched) {
        var words = [];
        names.forEach(function (name) {
          normalize(name).split(' ').forEach(function (word) {
            if (word.length > 3 && !STOPWORDS[word] && words.indexOf(word) === -1) words.push(word);
          });
        });
        var matchedWords = words.filter(function (word) { return contains(text, word); });
        if (matchedWords.length > 0) matched = true;
      }

      if (matched) hits.push(product);
    });

    return hits;
  }

  function productLine(product) {
    return '• **' + product.name + '** — ' + money(product.price) + ' / ' + product.unit;
  }

  function orderCta(biz) {
    var message = [
      'Halo ' + biz.name + ', saya mau pesan:',
      '- Menu: ',
      '- Jumlah: ',
      '- Level pedas: ',
      '- Alamat: ',
      '- Waktu antar: '
    ].join('\n');
    return { label: 'Pesan via WhatsApp', url: waLink(biz, message) };
  }

  /* ------------------------------ replies ------------------------------ */

  function greetingReply(biz) {
    var hour = new Date().getHours();
    var sapaan = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';
    return {
      id: 'greeting',
      text:
        sapaan + '! 👋 Selamat datang di **' + biz.name + '**.\n' +
        'Saya asisten virtual yang siap bantu info menu, harga, dan cara pesan.\n\n' +
        'Mau mulai dari mana?',
      quickReplies: ['Lihat menu', 'Best seller apa?', 'Cara pesan', 'Jam buka']
    };
  }

  var INTENTS = [
    {
      id: 'contact',
      keywords: [
        { k: 'whatsapp', w: 2 }, { k: 'chat admin', w: 2.5 }, { k: 'hubungi', w: 1.5 },
        { k: 'kontak', w: 1.5 }, { k: 'nomor admin', w: 2.5 }, { k: 'admin', w: 1.2 },
        { k: 'customer service', w: 2 }, { k: 'telepon', w: 1.5 }, { k: 'manusia', w: 1.5 },
        { k: 'media sosial', w: 1 }, { k: 'instagram', w: 1.2 }
      ],
      handler: function (ctx) {
        var biz = ctx.biz;
        return {
          text:
            'Biar dibantu admin langsung, chat kami di WhatsApp ya 👇\n' +
            '**' + biz.whatsappDisplay + '**\n\n' +
            'Jam balas admin: ' + biz.hours.map(function (h) { return h.open + '–' + h.close; }).join(' & ') + '.\n' +
            'Instagram: ' + biz.instagram,
          quickReplies: ['Cara pesan', 'Jam buka', 'Lihat menu'],
          cta: { label: 'Chat admin di WhatsApp', url: waLink(biz, 'Halo admin ' + biz.name + ', saya mau tanya sesuatu.') }
        };
      }
    },
    {
      id: 'complaint',
      keywords: [
        { k: 'komplain', w: 2.5 }, { k: 'keluhan', w: 2 }, { k: 'rusak', w: 1.5 },
        { k: 'basi', w: 2 }, { k: 'salah pesanan', w: 2.5 }, { k: 'refund', w: 2.5 },
        { k: 'uang kembali', w: 2.5 }, { k: 'belum sampai', w: 2.5 }, { k: 'telat', w: 1.5 },
        { k: 'lama', w: 1 }, { k: 'kecewa', w: 1.5 }, { k: 'ganti', w: 1 }
      ],
      handler: function (ctx) {
        return {
          text:
            'Mohon maaf banget atas pengalaman yang kurang menyenangkan 🙏\n' +
            'Biar cepat ditangani, kirim ke admin: nomor pesanan, foto produk, dan keluhannya. Admin akan bantu proses ganti atau refund sesuai kondisi.',
          quickReplies: ['Hubungi admin', 'Jam buka'],
          cta: { label: 'Laporkan ke admin', url: waLink(ctx.biz, 'Halo admin, saya mau komplain pesanan:\n- Nomor pesanan: \n- Masalah: ') }
        };
      }
    },
    {
      id: 'hours',
      keywords: [
        { k: 'jam buka', w: 3 }, { k: 'jam operasional', w: 3 }, { k: 'buka jam', w: 2.5 },
        { k: 'tutup jam', w: 2.5 }, { k: 'buka', w: 1 }, { k: 'tutup', w: 1 },
        { k: 'operasional', w: 2 }, { k: 'hari apa', w: 1.5 }, { k: 'libur', w: 1.5 }
      ],
      handler: function (ctx) {
        var biz = ctx.biz;
        return {
          text:
            'Jam buka **' + biz.name + '**:\n' +
            biz.hours.map(function (h) { return '• ' + h.day + ': ' + h.open + ' – ' + h.close; }).join('\n') +
            '\n\n' + biz.lastOrderNote,
          quickReplies: ['Lokasi', 'Cara pesan', 'Bisa kirim?']
        };
      }
    },
    {
      id: 'location',
      keywords: [
        { k: 'lokasi', w: 2.5 }, { k: 'alamat', w: 2.5 }, { k: 'dimana', w: 2 },
        { k: 'maps', w: 2 }, { k: 'outlet', w: 2 }, { k: 'cabang', w: 1.5 },
        { k: 'toko', w: 1.2 }, { k: 'tempat', w: 1 }
      ],
      handler: function (ctx) {
        var biz = ctx.biz;
        return {
          text:
            'Saat ini **' + biz.name + '** hanya punya satu outlet ya kak.\n\n' +
            'Alamatnya:\n**' + biz.address + '**\n\n' +
            'Kalau butuh dikirim ke luar area, chat admin dulu untuk cek kemungkinan pengiriman.',
          quickReplies: ['Jam buka', 'Bisa kirim?', 'Cara pesan'],
          cta: { label: 'Buka Google Maps', url: biz.mapsUrl }
        };
      }
    },
    {
      id: 'delivery',
      keywords: [
        { k: 'kirim', w: 1.5 }, { k: 'antar', w: 1.5 }, { k: 'delivery', w: 2 },
        { k: 'gofood', w: 2.5 }, { k: 'grabfood', w: 2.5 }, { k: 'shopeefood', w: 2.5 },
        { k: 'ongkir', w: 2.5 }, { k: 'ojek', w: 1.5 }, { k: 'kurir', w: 1.5 },
        { k: 'sampai', w: 1 }, { k: 'radius', w: 1.5 }, { k: 'luar kota', w: 2 }
      ],
      handler: function (ctx) {
        var biz = ctx.biz;
        return {
          text:
            'Kami melayani pengiriman lewat:\n• ' + biz.orderChannels.join('\n• ') + '\n\n' +
            '**Area:**\n' + biz.deliveryAreas.map(function (a) { return '• ' + a; }).join('\n') + '\n\n' +
            'Ongkir: ' + biz.deliveryFee + '\n' +
            'Minimum order: ' + money(biz.minOrder),
          quickReplies: ['Cara pesan', 'Jam buka', 'Pembayaran']
        };
      }
    },
    {
      id: 'payment',
      keywords: [
        { k: 'bayar', w: 2 }, { k: 'pembayaran', w: 2.5 }, { k: 'qris', w: 2.5 },
        { k: 'transfer', w: 2 }, { k: 'cod', w: 2 }, { k: 'cash', w: 2 },
        { k: 'tunai', w: 2 }, { k: 'e wallet', w: 2 }, { k: 'gopay', w: 2 },
        { k: 'ovo', w: 2 }, { k: 'dana', w: 2 }, { k: 'rekening', w: 1.5 }
      ],
      handler: function (ctx) {
        var biz = ctx.biz;
        return {
          text:
            'Metode pembayaran yang kami terima:\n' +
            biz.payments.map(function (p) { return '• ' + p; }).join('\n') +
            '\n\nUntuk transfer, kirim bukti pembayaran ke admin agar pesanan langsung diproses.',
          quickReplies: ['Cara pesan', 'Bisa kirim?', 'Hubungi admin']
        };
      }
    },
    {
      id: 'promo',
      keywords: [
        { k: 'promo', w: 2.5 }, { k: 'diskon', w: 2.5 }, { k: 'voucher', w: 2.5 },
        { k: 'potongan', w: 2 }, { k: 'murah', w: 1.5 }, { k: 'gratis', w: 1.5 },
        { k: 'paket hemat', w: 2.5 }, { k: 'bundling', w: 2 }
      ],
      handler: function (ctx) {
        var promos = ctx.catalog.promotions || [];
        if (!promos.length) {
          return {
            text:
              'Saat ini belum ada promo aktif ya kak 🙏\n' +
              'Promo dan menu baru selalu kami umumkan di Instagram ' + ctx.biz.instagram + '.',
            quickReplies: ['Lihat menu', 'Best seller apa?', 'Cara pesan']
          };
        }
        return {
          text:
            'Promo yang sedang berjalan:\n\n' +
            promos.map(function (p) {
              return '• **' + p.title + '** — ' + p.detail + (p.validUntil ? ' (s/d ' + p.validUntil + ')' : '');
            }).join('\n') +
            '\n\nSebutkan kode promo saat memesan ya.',
          quickReplies: ['Cara pesan', 'Lihat menu']
        };
      }
    },
    {
      id: 'allergy',
      keywords: [
        { k: 'alergi', w: 2.5 }, { k: 'halal', w: 2.5 }, { k: 'bahan', w: 1.5 },
        { k: 'komposisi', w: 2 }, { k: 'mengandung', w: 1.5 }, { k: 'kacang', w: 1.5 },
        { k: 'gluten', w: 1.5 }, { k: 'babi', w: 2 }, { k: 'pork', w: 2 },
        { k: 'telur', w: 1.5 }, { k: 'susu', w: 1.5 }
      ],
      handler: function (ctx) {
        var policies = ctx.catalog.policies || {};
        return {
          text:
            '**Halal:** ' + (policies.halal || '-') + '\n\n' +
            '**Info allergen:**\n' + (policies.allergens || []).map(function (a) { return '• ' + a; }).join('\n') +
            '\n\nKalau punya alergi tertentu, tulis di catatan pesanan dan konfirmasi ke admin ya kak.',
          quickReplies: ['Hubungi admin', 'Lihat menu']
        };
      }
    },
    {
      id: 'storage',
      keywords: [
        { k: 'tahan berapa', w: 2.5 }, { k: 'disimpan', w: 2 }, { k: 'simpan', w: 1.5 },
        { k: 'frozen', w: 2 }, { k: 'freezer', w: 2 }, { k: 'kadaluarsa', w: 2.5 },
        { k: 'expired', w: 2.5 }, { k: 'awet', w: 1.5 }, { k: 'beku', w: 1.5 },
        { k: 'dipanaskan', w: 2 }, { k: 'reheat', w: 2 }
      ],
      handler: function (ctx) {
        return {
          text: (ctx.catalog.policies || {}).storage || 'Silakan tanyakan langsung ke admin untuk info penyimpanan.',
          quickReplies: ['Lihat menu', 'Cara pesan']
        };
      }
    },
    {
      id: 'catering',
      keywords: [
        { k: 'katering', w: 3 }, { k: 'catering', w: 3 }, { k: 'acara', w: 1.5 },
        { k: 'partai', w: 1.5 }, { k: 'event', w: 1.5 }, { k: 'pesanan besar', w: 2.5 },
        { k: 'banyak', w: 1 }, { k: 'grosir', w: 2 }, { k: 'reseller', w: 1.5 }
      ],
      handler: function (ctx) {
        return {
          text: (ctx.catalog.policies || {}).catering || 'Hubungi admin untuk pesanan dalam jumlah banyak.',
          quickReplies: ['Hubungi admin', 'Lihat menu'],
          cta: { label: 'Tanya katering via WhatsApp', url: waLink(ctx.biz, 'Halo admin, saya mau tanya pesanan katering/acara.') }
        };
      }
    },
    {
      id: 'spicy',
      keywords: [
        { k: 'pedas', w: 2 }, { k: 'level', w: 1.8 }, { k: 'mentai', w: 1.2 },
        { k: 'sambal', w: 1.8 }, { k: 'spicy', w: 2 }, { k: 'kepedasan', w: 2 },
        { k: 'sambalnya', w: 1.5 }
      ],
      handler: function (ctx) {
        var product = ctx.products[0] || availableProducts(ctx.catalog)[0] || {};
        var levels = product.spicy || [];
        return {
          text:
            'Soal pedas, kamu bisa atur sesuka hati 🌶️\n' +
            (levels.length ? levels.map(function (l) { return '• ' + l; }).join('\n') : '• Level bisa diminta saat memesan.') +
            '\n\nSaus mentai rasanya gurih creamy dan tidak pedas. Kalau tidak suka pedas, minta sambal dipisah atau level 0 ya kak.',
          quickReplies: ['Lihat menu', 'Cara pesan', 'Best seller apa?']
        };
      }
    },
    {
      id: 'portion',
      keywords: [
        { k: 'porsi', w: 2 }, { k: 'isi', w: 1.5 }, { k: 'tusuk', w: 1.8 },
        { k: 'berapa pcs', w: 2.5 }, { k: 'kenyang', w: 1.5 }, { k: 'gram', w: 1.5 },
        { k: 'buat berapa orang', w: 2.5 }, { k: 'berat', w: 1.2 }
      ],
      handler: function (ctx) {
        return {
          text:
            'Isi tiap porsi:\n' +
            availableProducts(ctx.catalog).map(function (p) {
              return '• **' + p.name + '** (' + money(p.price) + '): ' + p.contents;
            }).join('\n') +
            '\n\nSate Taichan Mentai 8 pcs cocok untuk 1 orang yang cukup lapar atau dibagi berdua sebagai camilan.',
          quickReplies: ['Cara pesan', 'Harga', 'Best seller apa?']
        };
      }
    },
    {
      id: 'order',
      keywords: [
        { k: 'cara pesan', w: 3 }, { k: 'cara order', w: 3 }, { k: 'cara beli', w: 3 },
        { k: 'pemesanan', w: 2 }, { k: 'order', w: 1.2 }, { k: 'pesan', w: 1 },
        { k: 'beli', w: 1.2 }, { k: 'checkout', w: 2 }, { k: 'booking', w: 1.5 }
      ],
      handler: function (ctx) {
        var biz = ctx.biz;
        return {
          text:
            'Cara pesan paling gampang:\n' +
            '1. Pilih menu (Sate Taichan Mentai / Taichan Rice Bowl).\n' +
            '2. Chat WhatsApp atau order lewat ' + biz.orderChannels.join(', ') + '.\n' +
            '3. Kirim format pesanan: nama, menu & jumlah, level pedas, alamat, waktu antar.\n' +
            '4. Konfirmasi pembayaran, lalu pesanan dibuat fresh dan dikirim.\n\n' +
            'Minimum order ' + money(biz.minOrder) + ' (bisa digabung dengan teman).',
          quickReplies: ['Lihat menu', 'Pembayaran', 'Bisa kirim?'],
          cta: orderCta(biz)
        };
      }
    },
    {
      id: 'price',
      keywords: [
        { k: 'harga', w: 2 }, { k: 'harga menu', w: 3 }, { k: 'daftar harga', w: 3 },
        { k: 'biaya', w: 1.5 }, { k: 'tarif', w: 1.5 }, { k: 'pricelist', w: 2.5 },
        { k: 'berapa harga', w: 2.5 }, { k: 'harga berapa', w: 2.5 }, { k: 'mahal', w: 1 }
      ],
      handler: function (ctx) {
        var items = ctx.products.length ? ctx.products : availableProducts(ctx.catalog);
        var addons = (ctx.biz.addons || []);
        var intro = ctx.products.length ? 'Harga untuk pilihan kamu:' : 'Daftar harga menu kami:';
        return {
          text:
            intro + '\n' + items.map(productLine).join('\n') +
            (addons.length
              ? '\n\n**Tambahan:**\n' + addons.map(function (a) { return '• ' + a.name + ' — ' + money(a.price); }).join('\n')
              : '') +
            '\n\nHarga belum termasuk ongkir ya kak.',
          quickReplies: ['Cara pesan', 'Bisa kirim?', 'Best seller apa?'],
          cta: orderCta(ctx.biz)
        };
      }
    },
    {
      id: 'recommend',
      keywords: [
        { k: 'rekomendasi', w: 3 }, { k: 'rekomen', w: 2.5 }, { k: 'best seller', w: 3 },
        { k: 'bestseller', w: 3 }, { k: 'favorit', w: 2 }, { k: 'paling laris', w: 2.5 },
        { k: 'paling enak', w: 2.5 }, { k: 'saran', w: 1.5 }, { k: 'menu baru', w: 2 },
        { k: 'enak', w: 1 }
      ],
      handler: function (ctx) {
        var items = availableProducts(ctx.catalog);
        var picks = items.filter(function (p) {
          return /best seller|favorit|terlaris/i.test((p.badge || '') + ' ' + (p.tags || []).join(' '));
        });
        if (!picks.length) picks = items.slice(0, 2);
        return {
          text:
            'Kalau bingung, ini yang paling sering dipesan 👇\n' +
            'Cocok banget buat first timer.',
          products: picks,
          quickReplies: ['Harga', 'Cara pesan', 'Lihat semua menu']
        };
      }
    },
    {
      id: 'menu',
      keywords: [
        { k: 'menu', w: 1.5 }, { k: 'jual apa', w: 3 }, { k: 'jualan', w: 2 },
        { k: 'produk', w: 2 }, { k: 'varian', w: 2 }, { k: 'daftar menu', w: 3 },
        { k: 'makanan', w: 1.5 }, { k: 'sate', w: 1 }, { k: 'rice bowl', w: 1.5 },
        { k: 'taichan', w: 0.6 }, { k: 'apa saja', w: 1.5 }
      ],
      handler: function (ctx) {
        return {
          text: 'Ini menu **' + ctx.biz.name + '** yang tersedia sekarang 👇',
          products: availableProducts(ctx.catalog),
          quickReplies: ['Berapa harganya?', 'Best seller apa?', 'Cara pesan']
        };
      }
    },
    {
      id: 'thanks',
      keywords: [
        { k: 'terima kasih', w: 2 }, { k: 'oke', w: 1 }, { k: 'sip', w: 1 },
        { k: 'baik', w: 1 }, { k: 'nice', w: 1 }
      ],
      handler: function () {
        return {
          text: 'Sama-sama, kak! 😊 Kalau ada yang mau ditanyakan lagi, tinggal chat ya.',
          quickReplies: ['Lihat menu', 'Cara pesan']
        };
      }
    },
    {
      id: 'bye',
      keywords: [
        { k: 'bye', w: 2 }, { k: 'dadah', w: 2 }, { k: 'sampai jumpa', w: 2.5 },
        { k: 'selamat tinggal', w: 2.5 }, { k: 'cukup', w: 1 }, { k: 'sudah dulu', w: 2 }
      ],
      handler: function () {
        return {
          text: 'Terima kasih sudah mampir ke Taichan T! Semoga harimu menyenangkan 🍢',
          quickReplies: []
        };
      }
    },
    {
      id: 'greeting',
      keywords: [
        { k: 'halo', w: 1 }, { k: 'hai', w: 1 }, { k: 'hello', w: 1 }, { k: 'hi', w: 1 },
        { k: 'pagi', w: 0.8 }, { k: 'siang', w: 0.8 }, { k: 'sore', w: 0.8 },
        { k: 'malam', w: 0.8 }, { k: 'assalamualaikum', w: 2 }, { k: 'permisi', w: 1 }
      ],
      handler: function (ctx) {
        return greetingReply(ctx.biz);
      }
    }
  ];

  /* ------------------------------ engine ------------------------------ */

  function prepareIntents() {
    return INTENTS.map(function (intent) {
      return {
        id: intent.id,
        keywords: intent.keywords.map(function (kw) {
          if (typeof kw === 'string') return { k: normalize(kw), w: 1 };
          return { k: normalize(kw.k), w: kw.w == null ? 1 : kw.w };
        }),
        handler: intent.handler
      };
    });
  }

  function createEngine(catalog) {
    if (!catalog || !catalog.business) throw new Error('Katalog Taichan T tidak valid.');
    var prepared = prepareIntents();

    function respond(rawText) {
      var text = normalize(rawText);
      if (!text) return null;

      var ctx = {
        text: text,
        catalog: catalog,
        biz: catalog.business,
        products: findProducts(text, catalog)
      };

      var best = null;
      prepared.forEach(function (intent) {
        var score = 0;
        intent.keywords.forEach(function (kw) {
          if (kw.k && contains(text, kw.k)) score += kw.w;
        });
        if (score > 0 && (!best || score > best.score)) best = { intent: intent, score: score };
      });

      if (best && best.score >= 0.9) {
        var reply = best.intent.handler(ctx) || {};
        return {
          id: reply.id || best.intent.id,
          text: reply.text || '',
          products: reply.products || [],
          productIds: (reply.products || []).map(function (p) { return p.id; }),
          quickReplies: reply.quickReplies || [],
          cta: reply.cta || null,
          source: 'rule'
        };
      }

      // Fallback: FAQ kustom dari katalog
      var faqBest = null;
      (catalog.faq || []).forEach(function (item) {
        var score = 0;
        (item.keywords || []).forEach(function (keyword) {
          if (contains(text, keyword)) score += 1;
        });
        if (score > 0 && (!faqBest || score > faqBest.score)) faqBest = { item: item, score: score };
      });

      if (faqBest) {
        return {
          id: 'faq',
          text: faqBest.item.answer,
          products: [],
          productIds: [],
          quickReplies: ['Lihat menu', 'Cara pesan'],
          cta: null,
          source: 'faq'
        };
      }

      return null;
    }

    function welcome() {
      var reply = greetingReply(catalog.business);
      return {
        id: 'greeting',
        text: reply.text,
        products: [],
        productIds: [],
        quickReplies: reply.quickReplies,
        cta: null,
        source: 'rule'
      };
    }

    return {
      respond: respond,
      welcome: welcome,
      normalize: normalize,
      findProducts: function (text) { return findProducts(normalize(text), catalog); }
    };
  }

  return {
    createEngine: createEngine,
    normalize: normalize,
    _slang: SLANG
  };
});
