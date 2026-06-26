"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface OrderSummary {
  orderId: string;
  email: string;
  fullName: string;
  address: string;
  total: number;
  items: Array<{ title: string; quantity: number; price: number }>;
}

export default function CheckoutSuccessPage() {
  const [order, setOrder] = useState<OrderSummary | null>(null);

  useEffect(() => {
    try {
      const savedOrder = sessionStorage.getItem("last_order");
      if (savedOrder) {
        setOrder(JSON.parse(savedOrder));
      }
    } catch (e) {
      console.error("Failed to read simulated order parameters", e);
    }
  }, []);

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-6">
        <h2 className="font-serif text-3xl text-cream font-bold">Checking Order Registry</h2>
        <p className="text-sm text-cream/60">
          We are locating your order details. If this screen persists, return to the collection.
        </p>
        <Link
          href="/products"
          className="inline-block bg-gold hover:bg-gold-hover text-[#050B14] font-semibold text-xs uppercase tracking-widest px-8 py-3.5 transition-luxury"
        >
          View Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 flex-grow flex flex-col justify-center">
      <div className="border border-gold/15 bg-[#0B132B]/30 p-8 md:p-12 space-y-8 text-center relative overflow-hidden">
        {/* Decorative gold backdrop logo */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-gold/5 rounded-full blur-2xl pointer-events-none" />

        {/* Success Icon */}
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gold/10 text-gold border border-gold/30 mx-auto">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-8 h-8"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>

        <div className="space-y-4">
          <span className="text-xs uppercase tracking-[0.2em] text-gold font-bold">Fulfillment Succeeded</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">Coordinates Locked</h1>
          <p className="text-xs font-mono text-cream/50">Order Registry ID: {order.orderId}</p>
        </div>

        {/* Dispatch banner */}
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 text-left space-y-1">
          <p className="font-bold uppercase tracking-wider">📬 Dispatch Notification</p>
          <p>
            An automated tracking email containing GPS shipping vectors and invoice logs has been dispatched to{" "}
            <strong>{order.email}</strong>.
          </p>
        </div>

        {/* Order Details summary */}
        <div className="border-t border-b border-gold/15 py-6 text-left space-y-4">
          <h3 className="text-xs uppercase tracking-widest text-gold font-bold">Fulfillment Summary</h3>
          <div className="text-xs space-y-2">
            <p className="text-cream/80">
              <strong className="text-cream">Deliver to:</strong> {order.fullName}
            </p>
            <p className="text-cream/80">
              <strong className="text-cream">Address:</strong> {order.address}
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-[10px] uppercase tracking-widest text-gold/75 font-semibold">Registered Items</p>
            <div className="divide-y divide-gold/10">
              {order.items.map((item, index) => (
                <div key={index} className="py-2.5 flex justify-between text-xs text-cream/80">
                  <span>
                    {item.title} <span className="text-gold font-mono font-bold">x{item.quantity}</span>
                  </span>
                  <span className="font-mono text-cream font-medium">${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Final Amount display */}
        <div className="flex justify-between items-center text-sm font-bold">
          <span className="text-cream/70 uppercase tracking-wider text-xs">Total Debited</span>
          <span className="font-mono text-gold text-lg">${Number(order.total).toFixed(2)}</span>
        </div>

        {/* Action Button */}
        <div className="pt-4">
          <Link
            href="/products"
            className="block w-full bg-gold hover:bg-gold-hover text-[#050B14] font-semibold text-xs uppercase tracking-widest py-4 transition-luxury shadow-lg shadow-gold/5"
          >
            Continue Journey
          </Link>
        </div>
      </div>
    </div>
  );
}
