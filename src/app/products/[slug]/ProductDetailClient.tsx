"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart, Product } from "@/context/CartContext";

interface ProductDetailClientProps {
  product: Product;
  categoryName?: string;
}

export default function ProductDetailClient({
  product,
  categoryName,
}: ProductDetailClientProps) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const mainImage = product.images?.[0] || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=600";

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const isOutOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 flex-grow flex flex-col justify-center">
      {/* Back link */}
      <div className="mb-8">
        <Link
          href="/products"
          className="text-xs uppercase tracking-widest text-cream/65 hover:text-gold transition-luxury inline-flex items-center space-x-2"
        >
          <span>← Back to Collection</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
        {/* Left: Image Container */}
        <div className="border border-gold/10 bg-[#0B132B]/15 relative aspect-[4/5] overflow-hidden flex items-center justify-center">
          <Image
            src={mainImage}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            priority={true}
            className="object-cover"
          />
          {isOutOfStock && (
            <div className="absolute inset-0 bg-[#050B14]/85 flex items-center justify-center">
              <span className="border border-gold/40 px-6 py-2.5 text-sm uppercase tracking-widest text-gold font-bold">
                Sold Out
              </span>
            </div>
          )}
        </div>

        {/* Right: Product details */}
        <div className="flex flex-col justify-between py-2 space-y-8">
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs uppercase tracking-widest text-gold font-semibold">
              <span>{categoryName || "Exclusive Collection"}</span>
              <span className={product.stock > 3 ? "text-emerald-500" : "text-amber-500"}>
                {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-cream">
              {product.title}
            </h1>

            <div className="font-mono text-2xl font-semibold text-gold">
              ${Number(product.price).toFixed(2)}
            </div>

            {product.theme_tags && product.theme_tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.theme_tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs bg-gold/5 border border-gold/15 px-3 py-1 text-gold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="border-t border-gold/10 pt-6">
              <h3 className="text-xs uppercase tracking-widest text-cream/70 font-semibold mb-3">
                Overview
              </h3>
              <p className="text-sm leading-relaxed text-cream/75 font-light whitespace-pre-line">
                {product.description || "An exclusive catalog offering of rare quality, designed for deep exploration and refined minds."}
              </p>
            </div>
          </div>

          {/* Action Area */}
          <div className="border-t border-gold/10 pt-6 space-y-6">
            {!isOutOfStock && (
              <div className="flex items-center space-x-4">
                <span className="text-xs uppercase tracking-widest text-cream/60 font-semibold">Quantity</span>
                <div className="flex items-center border border-gold/20 bg-[#050B14]">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="px-4 py-2 hover:bg-gold/10 hover:text-gold transition-luxury disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    -
                  </button>
                  <span className="px-4 font-mono text-sm">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    disabled={quantity >= product.stock}
                    className="px-4 py-2 hover:bg-gold/10 hover:text-gold transition-luxury disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || added}
                className={`flex-1 py-4 uppercase text-sm font-semibold tracking-widest transition-luxury ${
                  added
                    ? "bg-emerald-600 text-cream"
                    : isOutOfStock
                    ? "bg-cream/10 text-cream/40 cursor-not-allowed border border-cream/10"
                    : "bg-gold hover:bg-gold-hover text-[#050B14] shadow-lg shadow-gold/5"
                }`}
              >
                {added ? "Added successfully!" : isOutOfStock ? "Out of Stock" : "Add to Cart"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
