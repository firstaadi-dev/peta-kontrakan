import { NextResponse } from "next/server";
import { cekSaldo } from "@/lib/digiflazz";

export const dynamic = "force-dynamic";

// Endpoint untuk pemilik toko: cek sisa deposit Digiflazz.
// Lindungi dengan ADMIN_TOKEN agar tidak bisa diakses publik.
export async function GET(request: Request) {
  const adminToken = process.env.ADMIN_TOKEN;
  if (adminToken) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${adminToken}`) {
      return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
    }
  }
  try {
    const deposit = await cekSaldo();
    return NextResponse.json({ deposit });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal cek saldo";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
