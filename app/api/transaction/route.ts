import { NextResponse } from "next/server";
import crypto from "crypto";
import { topup } from "@/lib/digiflazz";

export const dynamic = "force-dynamic";

const CUSTOMER_NO_RE = /^[0-9]{4,20}$/;
const SKU_RE = /^[a-zA-Z0-9_-]{1,50}$/;

function errorResponse(err: unknown) {
  const message = err instanceof Error ? err.message : "Transaksi gagal diproses";
  return NextResponse.json({ error: message }, { status: 502 });
}

// Membuat transaksi baru (beli pulsa/token/dll).
export async function POST(request: Request) {
  let body: { sku?: string; customerNo?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body harus JSON" }, { status: 400 });
  }

  const sku = body.sku?.trim() ?? "";
  const customerNo = body.customerNo?.trim() ?? "";
  if (!SKU_RE.test(sku)) {
    return NextResponse.json({ error: "Kode produk tidak valid" }, { status: 400 });
  }
  if (!CUSTOMER_NO_RE.test(customerNo)) {
    return NextResponse.json(
      { error: "Nomor tujuan harus angka 4-20 digit" },
      { status: 400 }
    );
  }

  const refId = `TRX-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
  try {
    const trx = await topup({ buyerSkuCode: sku, customerNo, refId });
    return NextResponse.json({ transaction: trx });
  } catch (err) {
    return errorResponse(err);
  }
}

// Cek status transaksi: Digiflazz mengembalikan status terkini jika
// transaksi dengan ref_id yang sama dikirim ulang.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const refId = searchParams.get("refId")?.trim() ?? "";
  const sku = searchParams.get("sku")?.trim() ?? "";
  const customerNo = searchParams.get("customerNo")?.trim() ?? "";

  if (!refId || !SKU_RE.test(sku) || !CUSTOMER_NO_RE.test(customerNo)) {
    return NextResponse.json(
      { error: "Parameter refId, sku, dan customerNo wajib diisi" },
      { status: 400 }
    );
  }

  try {
    const trx = await topup({ buyerSkuCode: sku, customerNo, refId });
    return NextResponse.json({ transaction: trx });
  } catch (err) {
    return errorResponse(err);
  }
}
