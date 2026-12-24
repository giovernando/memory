"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Clock3, PackageCheck, Search } from "lucide-react";
import { Header } from "@/components/header";
import { FooterSection } from "@/components/sections/footer-section";
import { formatCartTotal, parsePrice } from "@/components/cart-provider";
import {
  findDemoOrders,
  normalizePhone,
  type OrderHistoryRecord,
} from "@/lib/order-history";
import { getPaymentMethodLabel } from "@/lib/payment-methods";

const STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu konfirmasi",
  confirmed: "Pesanan dikonfirmasi",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export default function OrderHistoryPage() {
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<OrderHistoryRecord[]>([]);
  const [searched, setSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    if (normalizePhone(phone).length < 8) {
      setErrorMessage("Masukkan nomor telepon yang valid.");
      return;
    }

    try {
      setOrders(findDemoOrders(phone));
      setSearched(true);
    } catch (error) {
      console.error("Gagal membaca riwayat pesanan demo:", error);
      setErrorMessage("Riwayat pesanan lokal tidak dapat dibaca. Coba muat ulang halaman.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#2F3E30]">
      <Header />
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-32 sm:px-8">
        <div className="mb-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#738A75]">Pesanan Anda</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">Riwayat pesanan</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">
            Masukkan nomor telepon yang digunakan saat checkout untuk mencari pesanan di browser ini.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:p-7">
          <label className="flex-1 space-y-2 text-sm font-semibold">
            Nomor telepon / WhatsApp
            <input
              required
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              maxLength={30}
              className="w-full rounded-xl border border-stone-200 bg-[#F4F1EA]/50 px-4 py-3 font-normal outline-none focus:border-[#738A75]"
              placeholder="08xxxxxxxxxx"
            />
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#738A75] px-6 py-3 font-bold text-white transition-colors hover:bg-[#5E7560]">
            <Search className="h-4 w-4" />
            Cari pesanan
          </button>
        </form>

        <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          Mode demo: riwayat hanya tersimpan di browser/perangkat ini, bukan akun terverifikasi dan tidak tersinkron ke perangkat lain.
        </p>

        {errorMessage && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}

        {searched && orders.length === 0 && !errorMessage && (
          <section className="mt-8 rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
            <PackageCheck className="mx-auto h-10 w-10 text-[#738A75]" />
            <h2 className="mt-4 text-xl font-bold">Belum ada pesanan ditemukan</h2>
            <p className="mt-2 text-sm text-stone-500">Pastikan nomor telepon sama dengan yang digunakan saat checkout di browser ini.</p>
            <Link href="/menu" className="mt-6 inline-flex items-center gap-2 font-semibold text-[#5E7560] hover:underline">
              Lihat menu <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        )}

        {orders.length > 0 && (
          <section className="mt-8 space-y-4">
            {orders.map((order, index) => (
              <article key={order.order_code || order.id || `${order.created_at}-${index}`} className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#738A75]">Kode demo</p>
                    <h2 className="mt-1 text-lg font-bold">{order.order_code || order.id || "Pesanan lama"}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                      <Clock3 className="h-3.5 w-3.5" />
                      {new Date(order.created_at).toLocaleString("id-ID")}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#738A75]/10 px-3 py-1.5 text-xs font-bold text-[#526b54]">
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>

                <ul className="space-y-2 py-4">
                  {order.order_items.map((item, itemIndex) => (
                    <li key={`${item.id}-${itemIndex}`} className="flex justify-between gap-4 text-sm">
                      <span className="text-stone-600">{item.quantity} × {item.name}{item.size ? ` (${item.size})` : ""}</span>
                      <span className="shrink-0 font-semibold">
                        {formatCartTotal((parsePrice(item.price) + (item.sizeSurcharge || 0)) * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex justify-between border-t border-stone-100 pt-4 text-sm">
                  <span className="text-stone-500">
                    {order.fulfillment_type === "delivery" ? "Diantar" : "Ambil di kedai"}
                    {" · "}{getPaymentMethodLabel(order.payment_method)}
                  </span>
                  <span className="font-bold">Total {formatCartTotal(order.subtotal)}</span>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
      <FooterSection />
    </div>
  );
}
