# ⚡ Toko Pulsa — Digiflazz

Aplikasi web jualan **pulsa, paket data, token PLN, e-money, dan voucher game** berbasis [Next.js](https://nextjs.org) dengan API [Digiflazz](https://digiflazz.com).

## Fitur

- 🛍️ Katalog produk otomatis dari price list Digiflazz (dikelompokkan per kategori & brand, cache 10 menit)
- 💰 Margin keuntungan otomatis lewat env `MARGIN_FLAT` (harga jual = harga modal + margin)
- 🔄 Transaksi top-up + cek status (kirim ulang `ref_id` yang sama)
- 🧾 Riwayat transaksi tersimpan di browser pembeli (localStorage)
- 🔔 Endpoint webhook untuk notifikasi status dari Digiflazz (verifikasi HMAC-SHA1)
- 🏦 Endpoint admin cek saldo deposit (`/api/balance`, dilindungi `ADMIN_TOKEN`)
- 🧪 Mode sandbox (`DIGIFLAZZ_MODE=testing`) supaya bisa dicoba tanpa transaksi sungguhan

## Persiapan

1. Daftar di [digiflazz.com](https://digiflazz.com), lalu ambil **username** dan **API key** di menu **Atur Koneksi → API**. Untuk uji coba pakai *development key*.
2. Whitelist IP server kamu di menu yang sama (Digiflazz menolak request dari IP yang tidak terdaftar).
3. Salin konfigurasi:

   ```bash
   cp .env.example .env.local
   ```

   lalu isi `DIGIFLAZZ_USERNAME` dan `DIGIFLAZZ_API_KEY`.

## Menjalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Endpoint API

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/api/products` | Daftar produk aktif (harga sudah termasuk margin) |
| `POST` | `/api/transaction` | Buat transaksi — body `{ "sku": "...", "customerNo": "..." }` |
| `GET` | `/api/transaction?refId=&sku=&customerNo=` | Cek status transaksi |
| `POST` | `/api/webhook/digiflazz` | Penerima webhook Digiflazz |
| `GET` | `/api/balance` | Cek saldo deposit (header `Authorization: Bearer <ADMIN_TOKEN>`) |

## Webhook

Di **Atur Koneksi → Webhook**, isi URL `https://domain-kamu/api/webhook/digiflazz` beserta secret, lalu samakan secret tersebut di env `DIGIFLAZZ_WEBHOOK_SECRET`. Payload diverifikasi dengan header `X-Hub-Signature` (HMAC-SHA1).

## Masuk produksi

- Hapus `DIGIFLAZZ_MODE=testing` dan ganti ke *production key*.
- Isi `ADMIN_TOKEN` agar `/api/balance` tidak bisa diakses publik.
- Deposit saldo di Digiflazz sebelum menerima transaksi asli.

## Pengembangan selanjutnya

Versi awal ini sengaja **stateless** (tanpa database) supaya mudah di-deploy ke mana saja. Langkah lanjutan yang disarankan:

- Simpan transaksi ke database (mis. Postgres + Prisma) dan proses webhook untuk update status otomatis.
- Tambahkan pembayaran (mis. Midtrans/Xendit) sebelum meneruskan order ke Digiflazz — saat ini transaksi langsung memotong deposit Digiflazz kamu.
- Login admin + dasbor penjualan.
