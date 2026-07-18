"use client";

import { useEffect, useMemo, useState } from "react";

interface Product {
  sku: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  desc: string;
}

interface Transaction {
  ref_id: string;
  customer_no: string;
  buyer_sku_code: string;
  message: string;
  status: "Pending" | "Sukses" | "Gagal";
  sn?: string;
  price?: number;
}

interface HistoryItem {
  refId: string;
  sku: string;
  productName: string;
  customerNo: string;
  price: number;
  status: string;
  sn?: string;
  at: number;
}

const HISTORY_KEY = "toko-pulsa-history";

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

function loadHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function statusColor(status: string) {
  if (status === "Sukses") return "bg-green-100 text-green-700";
  if (status === "Gagal") return "bg-red-100 text-red-700";
  return "bg-yellow-100 text-yellow-700";
}

export default function Store() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<string>("");
  const [brand, setBrand] = useState<string>("");
  const [customerNo, setCustomerNo] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [buying, setBuying] = useState(false);
  const [result, setResult] = useState<{ trx?: Transaction; error?: string } | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [checkingRef, setCheckingRef] = useState<string | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
    fetch("/api/products")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Gagal memuat produk");
        setProducts(json.products);
        const firstCategory = json.products[0]?.category ?? "";
        setCategory(firstCategory);
      })
      .catch((err: Error) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))],
    [products]
  );
  const brands = useMemo(
    () => [...new Set(products.filter((p) => p.category === category).map((p) => p.brand))].sort(),
    [products, category]
  );
  const visible = useMemo(
    () =>
      products.filter(
        (p) => p.category === category && (brand === "" || p.brand === brand)
      ),
    [products, category, brand]
  );

  function saveHistory(items: HistoryItem[]) {
    setHistory(items);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  }

  async function handleBuy() {
    if (!selected) return;
    setBuying(true);
    setResult(null);
    try {
      const res = await fetch("/api/transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku: selected.sku, customerNo }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Transaksi gagal");
      const trx: Transaction = json.transaction;
      setResult({ trx });
      saveHistory([
        {
          refId: trx.ref_id,
          sku: selected.sku,
          productName: selected.name,
          customerNo,
          price: selected.price,
          status: trx.status,
          sn: trx.sn,
          at: Date.now(),
        },
        ...history,
      ].slice(0, 50));
    } catch (err) {
      setResult({ error: err instanceof Error ? err.message : "Transaksi gagal" });
    } finally {
      setBuying(false);
    }
  }

  async function handleCheckStatus(item: HistoryItem) {
    setCheckingRef(item.refId);
    try {
      const params = new URLSearchParams({
        refId: item.refId,
        sku: item.sku,
        customerNo: item.customerNo,
      });
      const res = await fetch(`/api/transaction?${params}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal cek status");
      const trx: Transaction = json.transaction;
      saveHistory(
        history.map((h) =>
          h.refId === item.refId ? { ...h, status: trx.status, sn: trx.sn ?? h.sn } : h
        )
      );
    } catch {
      // biarkan status lama jika pengecekan gagal
    } finally {
      setCheckingRef(null);
    }
  }

  if (loading) {
    return <p className="py-20 text-center text-gray-500">Memuat produk…</p>;
  }
  if (loadError) {
    return (
      <div className="mx-auto mt-16 max-w-lg rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">
        <p className="font-semibold">Gagal memuat produk</p>
        <p className="mt-2 text-sm">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Nomor tujuan */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <label className="block text-sm font-medium text-gray-700">
          Nomor tujuan / ID pelanggan
        </label>
        <input
          value={customerNo}
          onChange={(e) => setCustomerNo(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          placeholder="Contoh: 081234567890 atau ID PLN"
          className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Kategori */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => {
              setCategory(c);
              setBrand("");
            }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              c === category
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Brand */}
      {brands.length > 1 && (
        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5"
        >
          <option value="">Semua brand</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      )}

      {/* Produk */}
      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((p) => (
          <button
            key={p.sku}
            onClick={() => {
              setSelected(p);
              setResult(null);
            }}
            className={`rounded-xl border p-4 text-left transition ${
              selected?.sku === p.sku
                ? "border-blue-600 bg-blue-50 ring-2 ring-blue-600"
                : "border-gray-200 bg-white hover:border-blue-300"
            }`}
          >
            <p className="text-sm font-medium text-gray-900">{p.name}</p>
            <p className="text-xs text-gray-500">{p.brand}</p>
            <p className="mt-2 text-lg font-bold text-blue-700">{formatRupiah(p.price)}</p>
          </button>
        ))}
        {visible.length === 0 && (
          <p className="col-span-full py-8 text-center text-gray-500">
            Tidak ada produk pada kategori ini.
          </p>
        )}
      </div>

      {/* Konfirmasi beli */}
      {selected && (
        <div className="sticky bottom-4 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-900">{selected.name}</p>
              <p className="text-xs text-gray-500">
                {customerNo ? `Ke: ${customerNo}` : "Isi nomor tujuan dulu"}
              </p>
            </div>
            <button
              onClick={handleBuy}
              disabled={buying || customerNo.length < 4}
              className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white transition enabled:hover:bg-blue-700 disabled:opacity-40"
            >
              {buying ? "Memproses…" : `Beli ${formatRupiah(selected.price)}`}
            </button>
          </div>
          {result?.trx && (
            <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm">
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${statusColor(result.trx.status)}`}
              >
                {result.trx.status}
              </span>
              <p className="mt-1 text-gray-700">{result.trx.message}</p>
              {result.trx.sn && (
                <p className="mt-1 font-mono text-xs text-gray-600">SN: {result.trx.sn}</p>
              )}
            </div>
          )}
          {result?.error && (
            <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{result.error}</p>
          )}
        </div>
      )}

      {/* Riwayat */}
      {history.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold text-gray-900">Riwayat transaksi</h2>
          <ul className="divide-y divide-gray-100">
            {history.map((h) => (
              <li key={h.refId} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">{h.productName}</p>
                  <p className="text-xs text-gray-500">
                    {h.customerNo} · {formatRupiah(h.price)} ·{" "}
                    {new Date(h.at).toLocaleString("id-ID")}
                  </p>
                  {h.sn && <p className="font-mono text-xs text-gray-600">SN: {h.sn}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusColor(h.status)}`}
                  >
                    {h.status}
                  </span>
                  {h.status === "Pending" && (
                    <button
                      onClick={() => handleCheckStatus(h)}
                      disabled={checkingRef === h.refId}
                      className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      {checkingRef === h.refId ? "…" : "Cek status"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
