import crypto from "crypto";

const BASE_URL = "https://api.digiflazz.com/v1";

export interface DigiflazzProduct {
  product_name: string;
  category: string;
  brand: string;
  type: string;
  seller_name: string;
  price: number;
  buyer_sku_code: string;
  buyer_product_status: boolean;
  seller_product_status: boolean;
  unlimited_stock: boolean;
  stock: number;
  multi: boolean;
  start_cut_off: string;
  end_cut_off: string;
  desc: string;
}

export interface DigiflazzTransaction {
  ref_id: string;
  customer_no: string;
  buyer_sku_code: string;
  message: string;
  status: "Pending" | "Sukses" | "Gagal";
  rc: string;
  sn?: string;
  buyer_last_saldo?: number;
  price?: number;
}

function md5(input: string): string {
  return crypto.createHash("md5").update(input).digest("hex");
}

function getCredentials() {
  const username = process.env.DIGIFLAZZ_USERNAME;
  const apiKey = process.env.DIGIFLAZZ_API_KEY;
  if (!username || !apiKey) {
    throw new Error(
      "DIGIFLAZZ_USERNAME dan DIGIFLAZZ_API_KEY belum diisi. Salin .env.example ke .env.local lalu isi kredensial dari member.digiflazz.com."
    );
  }
  return { username, apiKey };
}

async function post<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!json || typeof json !== "object" || !("data" in json)) {
    throw new Error(`Respons tidak valid dari Digiflazz (HTTP ${res.status})`);
  }
  return (json as { data: T }).data;
}

export async function cekSaldo(): Promise<number> {
  const { username, apiKey } = getCredentials();
  const data = await post<{ deposit: number }>("/cek-saldo", {
    cmd: "deposit",
    username,
    sign: md5(username + apiKey + "depo"),
  });
  return data.deposit;
}

export async function getPriceList(): Promise<DigiflazzProduct[]> {
  const { username, apiKey } = getCredentials();
  const data = await post<DigiflazzProduct[] | { message: string }>("/price-list", {
    cmd: "prepaid",
    username,
    sign: md5(username + apiKey + "pricelist"),
  });
  if (!Array.isArray(data)) {
    throw new Error(`Gagal mengambil price list: ${data.message ?? "respons tidak dikenal"}`);
  }
  return data;
}

// Membuat transaksi baru. Memanggil ulang dengan ref_id yang sama akan
// mengembalikan status transaksi terkini (dipakai untuk cek status).
export async function topup(params: {
  buyerSkuCode: string;
  customerNo: string;
  refId: string;
}): Promise<DigiflazzTransaction> {
  const { username, apiKey } = getCredentials();
  const body: Record<string, unknown> = {
    username,
    buyer_sku_code: params.buyerSkuCode,
    customer_no: params.customerNo,
    ref_id: params.refId,
    sign: md5(username + apiKey + params.refId),
  };
  if (process.env.DIGIFLAZZ_MODE === "testing") {
    body.testing = true;
  }
  return post<DigiflazzTransaction>("/transaction", body);
}

// Digiflazz menandatangani payload webhook dengan HMAC-SHA1 memakai secret
// yang diset di menu Atur Koneksi > Webhook.
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.DIGIFLAZZ_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected =
    "sha1=" + crypto.createHmac("sha1", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
