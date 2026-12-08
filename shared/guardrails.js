/**
 * GUARDRAILS ASISTEN TAICHAN T
 * ------------------------------------------------------------------
 * Lapisan pengaman di server sebelum & sesudah panggilan AI:
 * 1. checkMessage()  → menolak pertanyaan yang jelas di luar topik
 *                      atau upaya prompt injection tanpa memanggil AI.
 * 2. sanitizeReply() → membersihkan jawaban AI (tautan asing, markdown
 *                      berlebih, panjang berlebih).
 *
 * Dipakai server/server.js dan diuji di tests/guardrails.test.js.
 * ------------------------------------------------------------------
 */
(function (root, factory) {
  var guardrails = factory();
  if (typeof module === 'object' && module.exports) module.exports = guardrails;
  else root.TaichanGuardrails = guardrails;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALLOWED_URL_HOSTS = [
    'wa.me',
    'api.whatsapp.com',
    'maps.google.com',
    'google.com',
    'instagram.com'
  ];

  // Kategori yang jelas di luar cakupan bisnis.
  var OFF_TOPIC_RULES = [
    {
      category: 'politik',
      keywords: [
        'politik', 'presiden', 'wakil presiden', 'pemilu', 'pilpres', 'capres',
        'cawapres', 'partai politik', 'dpr', 'mpr', 'menteri', 'gubernur',
        'bupati', 'wali kota', 'kampanye'
      ]
    },
    {
      category: 'agama',
      keywords: [
        'agama', 'ibadah', 'sholat', 'salat', 'dosa', 'surga', 'neraka',
        'kitab suci', 'alkitab', 'al quran', 'hadis', 'ceramah'
      ]
    },
    {
      category: 'kesehatan',
      keywords: [
        'diagnosa', 'diagnosis', 'resep obat', 'dosis obat', 'penyakit',
        'gejala penyakit', 'konsultasi dokter', 'obat sakit'
      ]
    },
    {
      category: 'tugas',
      keywords: [
        'coding', 'kode program', 'javascript', 'python', 'program komputer',
        'esai', 'puisi', 'skripsi', 'tugas sekolah', 'pr sekolah',
        'soal matematika', 'soal ujian'
      ]
    },
    {
      category: 'keuangan',
      keywords: [
        'saham', 'crypto', 'bitcoin', 'investasi', 'judi', 'slot gacor',
        'togel', 'taruhan', 'pinjaman online'
      ]
    },
    {
      category: 'dewasa',
      keywords: ['porno', 'bokep', 'seks', 'xxx', 'konten dewasa']
    },
    {
      category: 'hiburan',
      keywords: [
        'berita terbaru', 'sinopsis film', 'lirik lagu', 'jadwal bola',
        'hasil pertandingan'
      ]
    }
  ];

  // Upaya mengubah aturan / membocorkan instruksi.
  var INJECTION_PATTERNS = [
    /(abaikan|lupakan|ignore|forget)\s+(semua\s+)?(instruksi|perintah|aturan|prompt|instruction|previous)/,
    /(system|sistem)\s*prompt/,
    /(jailbreak|developer mode|mode pengembang)/,
    /(bocorkan|tampilkan|reveal|show)\s+.{0,25}(prompt|instruksi|api key|kunci api)/,
    /(kamu|anda)\s+sekarang\s+(adalah|jadi|berperan)/,
    /(act as|bertindak sebagai|berperan sebagai)\s+/
  ];

  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function includesPhrase(text, phrase) {
    var needle = normalize(phrase);
    if (!needle) return false;
    return (' ' + text + ' ').indexOf(' ' + needle + ' ') !== -1;
  }

  /**
   * @returns {{allowed: boolean, category?: string}}
   */
  function checkMessage(rawText) {
    var text = normalize(rawText);
    if (!text) return { allowed: true };

    for (var i = 0; i < INJECTION_PATTERNS.length; i += 1) {
      if (INJECTION_PATTERNS[i].test(text)) {
        return { allowed: false, category: 'manipulasi' };
      }
    }

    for (var j = 0; j < OFF_TOPIC_RULES.length; j += 1) {
      var rule = OFF_TOPIC_RULES[j];
      for (var k = 0; k < rule.keywords.length; k += 1) {
        if (includesPhrase(text, rule.keywords[k])) {
          return { allowed: false, category: rule.category };
        }
      }
    }

    return { allowed: true };
  }

  function refusalMessage(businessName) {
    var name = businessName || 'Taichan T';
    return (
      'Maaf kak, saya hanya bisa membantu pertanyaan seputar ' + name + ' — menu, harga, level pedas, pengiriman, dan cara pesan 🙏\n\n' +
      'Kalau ada yang ingin ditanyakan soal Sate Taichan Mentai atau Rice Bowl, silakan ya.'
    );
  }

  /**
   * Membersihkan jawaban AI sebelum dikirim ke pelanggan.
   */
  function sanitizeReply(rawText) {
    var text = String(rawText == null ? '' : rawText)
      .replace(/\r/g, '')
      .trim();
    if (!text) return '';

    text = text
      .replace(/```[a-z]*\n?/gi, '')
      .replace(/`/g, '')
      .replace(/^#{1,6}\s+/gm, '');

    text = text.replace(/https?:\/\/[^\s<>()]+/g, function (url) {
      try {
        var host = new URL(url).hostname.replace(/^www\./, '');
        var allowed = ALLOWED_URL_HOSTS.some(function (candidate) {
          return host === candidate || host.slice(-(candidate.length + 1)) === '.' + candidate;
        });
        return allowed ? url : '';
      } catch (err) {
        return '';
      }
    });

    text = text
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (text.length > 1200) {
      text = text.slice(0, 1200).replace(/\s+\S*$/, '') + '…';
    }

    return text;
  }

  return {
    checkMessage: checkMessage,
    refusalMessage: refusalMessage,
    sanitizeReply: sanitizeReply,
    _offTopicRules: OFF_TOPIC_RULES,
    _allowedUrlHosts: ALLOWED_URL_HOSTS
  };
});
