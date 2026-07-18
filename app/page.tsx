import Store from "@/components/Store";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <header className="mx-auto mb-8 max-w-3xl text-center">
        <h1 className="text-3xl font-bold text-gray-900">⚡ Toko Pulsa</h1>
        <p className="mt-2 text-gray-600">
          Pulsa, paket data, token PLN, e-money, dan voucher game
        </p>
      </header>
      <Store />
      <footer className="mx-auto mt-12 max-w-3xl text-center text-xs text-gray-400">
        Ditenagai API Digiflazz
      </footer>
    </main>
  );
}
