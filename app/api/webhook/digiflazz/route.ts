import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/digiflazz";

export const dynamic = "force-dynamic";

// Menerima notifikasi status transaksi dari Digiflazz.
// Set URL webhook + secret di member.digiflazz.com > Atur Koneksi > Webhook,
// lalu isi DIGIFLAZZ_WEBHOOK_SECRET dengan secret yang sama.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Signature tidak valid" }, { status: 401 });
  }

  let payload: { data?: { ref_id?: string; status?: string; sn?: string } };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Payload bukan JSON" }, { status: 400 });
  }

  const event = request.headers.get("x-digiflazz-event");
  const trx = payload.data;
  console.log(
    `[webhook] event=${event} ref_id=${trx?.ref_id} status=${trx?.status} sn=${trx?.sn ?? "-"}`
  );

  // Di sinilah nantinya update database transaksi / kirim notifikasi ke
  // pembeli. Versi awal ini stateless, jadi cukup dibalas 200 agar
  // Digiflazz tidak mengirim ulang.
  return NextResponse.json({ ok: true });
}
