import { NextResponse } from "next/server";
import { getPriceList, type DigiflazzProduct } from "@/lib/digiflazz";

export const dynamic = "force-dynamic";

export interface StoreProduct {
  sku: string;
  name: string;
  category: string;
  brand: string;
  type: string;
  price: number;
  desc: string;
  available: boolean;
  multi: boolean;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
let cache: { at: number; products: StoreProduct[] } | null = null;

function getMargin(): number {
  const margin = Number(process.env.MARGIN_FLAT ?? "500");
  return Number.isFinite(margin) && margin >= 0 ? margin : 500;
}

function toStoreProduct(p: DigiflazzProduct, margin: number): StoreProduct {
  return {
    sku: p.buyer_sku_code,
    name: p.product_name,
    category: p.category,
    brand: p.brand,
    type: p.type,
    price: p.price + margin,
    desc: p.desc,
    available:
      p.buyer_product_status &&
      p.seller_product_status &&
      (p.unlimited_stock || p.stock > 0),
    multi: p.multi,
  };
}

export async function GET() {
  try {
    if (!cache || Date.now() - cache.at > CACHE_TTL_MS) {
      const margin = getMargin();
      const list = await getPriceList();
      const products = list
        .map((p) => toStoreProduct(p, margin))
        .filter((p) => p.available)
        .sort((a, b) => a.price - b.price);
      cache = { at: Date.now(), products };
    }
    return NextResponse.json({ products: cache.products });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat produk";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
