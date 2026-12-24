"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  Banknote, CreditCard, Landmark, MapPin, MessageSquare, Minus, Phone, Plus,
  QrCode, ShoppingBag, Store, Trash2, Truck, UserRound,
} from "lucide-react";
import { Header } from "@/components/header";
import { FooterSection } from "@/components/sections/footer-section";
import { DemoQris } from "@/components/demo-qris";
import { formatCartTotal, parsePrice, useCart } from "@/components/cart-provider";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { createDemoOrderCode, saveDemoOrderHistory } from "@/lib/order-history";
import { getPaymentMethodLabel, PAYMENT_METHODS, type PaymentMethod } from "@/lib/payment-methods";

export default function CartPage() {
  const { items, isLoaded, subtotal, setQuantity, removeItem, clearCart } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderComplete, setOrderComplete] = useState(false);
  const [savedOffline, setSavedOffline] = useState(false);
  const [historySaveFailed, setHistorySaveFailed] = useState(false);
  const [orderCode, setOrderCode] = useState("");

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    if (items.length === 0) {
      setErrorMessage("Keranjang masih kosong.");
      return;
    }
    if (!paymentMethod) {
      setErrorMessage("Pilih metode pembayaran terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    const newOrderCode = createDemoOrderCode();
    const orderId = `demo_${newOrderCode}`;
    const order = {
      order_code: newOrderCode,
      customer_name: name.trim(),
      customer_phone: phone.trim(),
      fulfillment_type: fulfillment,
      payment_method: paymentMethod,
      delivery_address: fulfillment === "delivery" ? address.trim() : null,
      notes: notes.trim() || null,
      order_items: items.map(({ key, ...item }) => item),
      subtotal,
      status: "pending",
      created_at: new Date().toISOString(),
    };

    try {
      if (isSupabaseConfigured() && supabase) {
        const { error } = await supabase.from("orders").insert(order);
        if (error) throw error;
      } else {
        const savedOrders = localStorage.getItem("coffee_local_orders");
        const orders = savedOrders ? JSON.parse(savedOrders) : [];
        orders.unshift({ ...order, id: orderId, order_code: newOrderCode });
        localStorage.setItem("coffee_local_orders", JSON.stringify(orders));
        setSavedOffline(true);
      }

      try {
        saveDemoOrderHistory({
          ...order,
          id: orderId,
          order_code: newOrderCode,
        });
      } catch (historyError) {
        console.error("Pesanan tersimpan, tetapi riwayat demo gagal disimpan:", historyError);
        setHistorySaveFailed(true);
      }

      clearCart();
      setOrderCode(newOrderCode);
      setOrderComplete(true);
    } catch (error: unknown) {
      const errorInfo = typeof error === "object" && error !== null
        ? error as { code?: unknown; details?: unknown; hint?: unknown; message?: unknown }
        : {};
      const code = typeof errorInfo.code === "string" ? errorInfo.code : "";
      const message = [
        errorInfo.message,
        errorInfo.details,
        errorInfo.hint,
      ]
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
        .join(" ");
      const diagnostic = [code && `code=${code}`, message].filter(Boolean).join(" | ");

      console.error(
        "Gagal menyimpan pesanan:",
        diagnostic || "Supabase mengembalikan error kosong tanpa detail.",
      );
      if (code === "42501") {
        setErrorMessage("Supabase menolak penyimpanan pesanan. Pastikan policy INSERT pada tabel orders mengizinkan status pending.");
      } else if (code === "42P01" || code === "PGRST205" || /relation .* does not exist|schema cache/i.test(message)) {
        setErrorMessage("Tabel orders belum tersedia di Supabase. Jalankan supabase/orders.sql, lalu coba lagi.");
      } else if (code === "PGRST204") {
        setErrorMessage("Struktur tabel orders belum sesuai atau cache Supabase belum diperbarui. Jalankan supabase/orders.sql dan refresh schema cache.");
      } else {
        setErrorMessage(
          diagnostic
            ? `Pesanan gagal disimpan: ${diagnostic}`
            : "Pesanan gagal disimpan dan Supabase tidak mengirim detail penyebab. Periksa koneksi, konfigurasi Supabase, tabel orders, dan policy INSERT.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#2F3E30]">
      <Header />
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-32 sm:px-8">
        {orderComplete ? (
          <section className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#738A75]/10 text-[#5E7560]">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold">Pesanan diterima</h1>
            <p className="mt-3 text-stone-600">
              {historySaveFailed
                ? "Pesanan sudah diterima, tetapi riwayat demo tidak berhasil disimpan di browser ini."
                : savedOffline
                ? "Pesanan ini tersimpan di browser untuk mode demo. Hubungkan Supabase agar kedai dapat menerima pesanan secara online."
                : "Pesanan Anda tersimpan. Tim kedai akan menghubungi Anda untuk konfirmasi dan pembayaran."}
            </p>
            <p className="mt-5 rounded-xl bg-[#F4F1EA] p-3 text-sm">
              Kode pesanan demo: <strong>{orderCode}</strong>
            </p>
            <p className="mt-2 text-sm text-stone-600">
              Metode pembayaran: <strong>{getPaymentMethodLabel(paymentMethod)}</strong>
            </p>
            {paymentMethod === "bank_transfer" && (
              <section className="mt-5 rounded-2xl border border-[#738A75]/20 bg-[#738A75]/5 p-4 text-left">
                <div className="flex items-center gap-2 text-sm font-bold text-[#2F3E30]">
                  <Landmark className="h-4 w-4 text-[#738A75]" />
                  Rekening transfer demo
                </div>
                <p className="mt-3 text-xs text-stone-600">Bank Demo · Atas nama Memory Coffee (DEMO)</p>
                <p className="mt-1 font-mono text-lg font-bold tracking-wider text-[#2F3E30]">0000 0000 0000</p>
                <p className="mt-2 text-[11px] font-semibold text-amber-800">Nomor dummy. Jangan gunakan untuk transfer sungguhan.</p>
              </section>
            )}
            {paymentMethod === "qris" && (
              <section className="mt-5 flex flex-col items-center rounded-2xl border border-[#738A75]/20 bg-[#738A75]/5 p-4 text-center">
                <p className="text-sm font-bold text-[#2F3E30]">QRIS Demo</p>
                <div className="mt-3 rounded-xl border border-stone-200 bg-white p-2">
                  <DemoQris />
                </div>
                <p className="mt-2 text-[11px] font-semibold text-amber-800">Gambar dummy, tidak dapat dipindai atau digunakan untuk pembayaran.</p>
              </section>
            )}
            {paymentMethod === "cash" && (
              <p className="mt-5 rounded-xl bg-[#738A75]/5 p-4 text-sm text-stone-600">
                Pembayaran tunai dilakukan saat pesanan diambil atau diterima.
              </p>
            )}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/order-history" className="inline-flex rounded-full bg-[#738A75] px-6 py-3 font-semibold text-white hover:bg-[#5E7560]">
                Lihat riwayat
              </Link>
              <Link href="/menu" className="inline-flex rounded-full border border-[#738A75] px-6 py-3 font-semibold text-[#526b54] hover:bg-[#738A75]/10">
                Kembali ke menu
              </Link>
            </div>
          </section>
        ) : (
          <>
            <div className="mb-9">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#738A75]">Pesan online</p>
              <h1 className="mt-2 text-4xl font-bold tracking-tight">Keranjang Anda</h1>
            </div>

            {!isLoaded ? (
              <p className="py-12 text-center text-stone-500">Memuat keranjang...</p>
            ) : items.length === 0 ? (
              <section className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm">
                <ShoppingBag className="mx-auto h-10 w-10 text-[#738A75]" />
                <h2 className="mt-4 text-xl font-bold">Keranjang masih kosong</h2>
                <p className="mt-2 text-stone-500">Pilih kopi dan camilan favorit Anda dari menu.</p>
                <Link href="/menu" className="mt-6 inline-flex rounded-full bg-[#738A75] px-6 py-3 font-semibold text-white hover:bg-[#5E7560]">
                  Lihat menu
                </Link>
              </section>
            ) : (
              <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                <section className="space-y-4">
                  {items.map((item) => (
                    <article key={item.key} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm sm:gap-5 sm:p-5">
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-28 sm:w-28">
                        <Image src={item.image_url || "/placeholder.svg"} alt={item.name} fill sizes="112px" unoptimized className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h2 className="font-bold">{item.name}</h2>
                            <p className="mt-1 text-sm text-stone-500">{formatCartTotal(parsePrice(item.price) + item.sizeSurcharge)}</p>
                          </div>
                          <button type="button" onClick={() => removeItem(item.key)} aria-label={`Hapus ${item.name}`} className="rounded-full p-2 text-stone-400 hover:bg-red-50 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-stone-500">
                          {[
                            item.size,
                            item.sugar,
                            item.ice,
                            item.instructions,
                          ].filter(Boolean).join(" · ")}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center gap-3 rounded-full border border-stone-200 px-2 py-1">
                            <button type="button" aria-label="Kurangi jumlah" onClick={() => setQuantity(item.key, item.quantity - 1)} className="p-1 text-stone-600 hover:text-[#738A75]">
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-4 text-center text-sm font-bold">{item.quantity}</span>
                            <button type="button" aria-label="Tambah jumlah" onClick={() => setQuantity(item.key, item.quantity + 1)} className="p-1 text-stone-600 hover:text-[#738A75]">
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold">{formatCartTotal((parsePrice(item.price) + item.sizeSurcharge) * item.quantity)}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </section>

                <form onSubmit={handleCheckout} className="h-fit space-y-5 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
                  <div>
                    <h2 className="flex items-center gap-2 text-xl font-bold">
                      <UserRound className="h-5 w-5 text-[#738A75]" />
                      Data pemesan
                    </h2>
                    <p className="mt-1 text-sm text-stone-500">Kami akan menghubungi Anda untuk konfirmasi pesanan.</p>
                  </div>
                  <label className="block space-y-2 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <UserRound className="h-4 w-4 text-[#738A75]" />
                      Nama
                    </span>
                    <input required value={name} onChange={(event) => setName(event.target.value)} maxLength={100} className="w-full rounded-xl border border-stone-200 bg-[#F4F1EA]/50 px-4 py-3 font-normal outline-none focus:border-[#738A75]" placeholder="Nama Anda" />
                  </label>
                  <label className="block space-y-2 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#738A75]" />
                      Nomor telepon / WhatsApp
                    </span>
                    <input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} className="w-full rounded-xl border border-stone-200 bg-[#F4F1EA]/50 px-4 py-3 font-normal outline-none focus:border-[#738A75]" placeholder="08xxxxxxxxxx" />
                  </label>
                  <fieldset className="space-y-2">
                    <legend className="flex items-center gap-2 text-sm font-semibold">
                      <Truck className="h-4 w-4 text-[#738A75]" />
                      Cara menerima pesanan
                    </legend>
                    <div className="grid grid-cols-2 gap-3">
                      {(["pickup", "delivery"] as const).map((value) => (
                        <button key={value} type="button" onClick={() => setFulfillment(value)} className={`rounded-xl border px-3 py-3 text-sm font-semibold ${fulfillment === value ? "border-[#738A75] bg-[#738A75]/10 text-[#526b54]" : "border-stone-200 text-stone-600"}`}>
                          <span className="flex items-center justify-center gap-2">
                            {value === "pickup" ? <Store className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
                            {value === "pickup" ? "Ambil di kedai" : "Diantar"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="space-y-2">
                    <legend className="flex items-center gap-2 text-sm font-semibold">
                      <CreditCard className="h-4 w-4 text-[#738A75]" />
                      Metode pembayaran <span className="text-red-600">*</span>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {PAYMENT_METHODS.map((method) => (
                        <label
                          key={method.value}
                          className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-colors ${
                            paymentMethod === method.value
                              ? "border-[#738A75] bg-[#738A75]/10 text-[#526b54]"
                              : "border-stone-200 text-stone-600 hover:border-[#738A75]"
                          }`}
                        >
                          <input
                            required
                            type="radio"
                            name="payment_method"
                            value={method.value}
                            checked={paymentMethod === method.value}
                            onChange={() => setPaymentMethod(method.value)}
                            className="accent-[#738A75]"
                          />
                          {method.value === "bank_transfer" ? (
                            <Landmark className="h-4 w-4" />
                          ) : method.value === "qris" ? (
                            <QrCode className="h-4 w-4" />
                          ) : (
                            <Banknote className="h-4 w-4" />
                          )}
                          {method.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <p className="text-xs leading-relaxed text-stone-500">Instruksi pembayaran akan muncul setelah pesanan berhasil dibuat. Fitur pembayaran masih demo.</p>
                  {fulfillment === "delivery" && (
                    <label className="block space-y-2 text-sm font-semibold">
                      <span className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#738A75]" />
                        Alamat pengantaran
                      </span>
                      <textarea required value={address} onChange={(event) => setAddress(event.target.value)} maxLength={500} rows={3} className="w-full resize-y rounded-xl border border-stone-200 bg-[#F4F1EA]/50 px-4 py-3 font-normal outline-none focus:border-[#738A75]" placeholder="Alamat lengkap" />
                    </label>
                  )}
                  <label className="block space-y-2 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-[#738A75]" />
                      Catatan pesanan <span className="font-normal text-stone-400">(opsional)</span>
                    </span>
                    <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={500} rows={2} className="w-full resize-y rounded-xl border border-stone-200 bg-[#F4F1EA]/50 px-4 py-3 font-normal outline-none focus:border-[#738A75]" placeholder="Catatan tambahan" />
                  </label>
                  <div className="flex items-center justify-between border-t border-stone-100 pt-4 font-bold">
                    <span>Subtotal</span>
                    <span>{formatCartTotal(subtotal)}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-stone-500">Biaya antar dan pembayaran akan dikonfirmasi oleh tim kedai.</p>
                  {errorMessage && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
                  <button disabled={submitting} type="submit" className="w-full rounded-full bg-[#738A75] px-6 py-3.5 font-bold text-white transition-colors hover:bg-[#5E7560] disabled:cursor-not-allowed disabled:opacity-60">
                    {submitting ? "Mengirim pesanan..." : "Buat pesanan"}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </main>
      <FooterSection />
    </div>
  );
}
