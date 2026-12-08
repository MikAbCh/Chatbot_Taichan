'use strict';

/**
 * Test cepat untuk engine rule-based.
 * Jalankan: npm test
 */

const assert = require('node:assert/strict');
const catalog = require('../shared/catalog.js');
const { createEngine } = require('../shared/intent-engine.js');

const engine = createEngine(catalog);

const cases = [
  { q: 'halo', id: 'greeting' },
  { q: 'assalamualaikum kak', id: 'greeting' },
  { q: 'menu apa aja', id: 'menu' },
  { q: 'jual apa min', id: 'menu' },
  { q: 'sate taichan mentai harganya berapa', id: 'price', contains: '23.000' },
  { q: 'brp harga rice bowl', id: 'price', contains: '18.000' },
  { q: 'berapa harga menu', id: 'price' },
  { q: 'best seller apa', id: 'recommend' },
  { q: 'rekomendasi dong', id: 'recommend' },
  { q: 'jam buka', id: 'hours' },
  { q: 'buka sampai jam berapa', id: 'hours' },
  { q: 'lokasi outlet dimana', id: 'location' },
  { q: 'bisa kirim ke depok ga', id: 'delivery' },
  { q: 'ada gofood?', id: 'delivery' },
  { q: 'cara pesan gimana', id: 'order' },
  { q: 'metode pembayaran apa aja', id: 'payment' },
  { q: 'ada promo ga', id: 'promo' },
  { q: 'pedes ga sambalnya', id: 'spicy' },
  { q: 'level pedas bisa pilih?', id: 'spicy' },
  { q: 'satu porsi isi berapa pcs', id: 'portion' },
  { q: 'produknya halal ga', id: 'allergy' },
  { q: 'ada alergi kacang?', id: 'allergy' },
  { q: 'tahan berapa lama kalau disimpan', id: 'storage' },
  { q: 'bisa catering buat acara 50 porsi', id: 'catering' },
  { q: 'pesanan saya belum sampai', id: 'complaint' },
  { q: 'nomor whatsapp admin', id: 'contact' },
  { q: 'makasih kak', id: 'thanks' },
  { q: 'oke sip', id: 'thanks' },
  { q: 'dadah', id: 'bye' },
  { q: 'qwertyuiop asdfgh', id: null },
  { q: 'berapa tinggi gunung everest', id: null }
];

let passed = 0;
const failures = [];

for (const test of cases) {
  const reply = engine.respond(test.q);
  const actualId = reply ? reply.id : null;

  try {
    assert.equal(actualId, test.id, `"${test.q}" -> intent "${actualId}", diharapkan "${test.id}"`);
    if (test.contains) {
      assert.ok(
        reply.text.includes(test.contains),
        `"${test.q}" -> teks "${reply.text}" tidak memuat "${test.contains}"`
      );
    }
    passed += 1;
  } catch (err) {
    failures.push(err.message);
  }
}

// Test deteksi produk & kartu menu
const menuReply = engine.respond('menu');
assert.ok(menuReply.productIds.includes('sate-taichan-mentai'), 'Menu harus memuat Sate Taichan Mentai');
assert.ok(menuReply.productIds.includes('taichan-rice-bowl'), 'Menu harus memuat Taichan Rice Bowl');

const product = engine.findProducts('harga sate mentai');
assert.deepEqual(product.map((p) => p.id), ['sate-taichan-mentai'], 'Deteksi produk sate mentai gagal');

console.log('');
if (failures.length) {
  console.error(`✖ ${failures.length} test gagal, ${passed} lulus\n`);
  failures.forEach((message) => console.error('  - ' + message));
  process.exit(1);
}

console.log(`✔ Semua ${passed} test intent lulus.`);
console.log(`✔ Deteksi produk & kartu menu OK.`);
