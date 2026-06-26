"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  price: number;
  stock: number;
  description?: string;
  category_id?: string;
  theme_tags?: string[];
  images?: string[];
}

interface ProductCatalogProps {
  initialProducts: Product[];
  categories: Category[];
  initialSearchParams: { [key: string]: string | string[] | undefined };
}

export default function ProductCatalog({
  initialProducts,
  categories,
  initialSearchParams,
}: ProductCatalogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get initial values from props (Server resolved) or URL query
  const initialCategory = (initialSearchParams.category as string) || "";
  const initialTheme = (initialSearchParams.theme as string) || "";
  const initialSearch = (initialSearchParams.q as string) || "";

  // State
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedTheme, setSelectedTheme] = useState(initialTheme);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [priceRange, setPriceRange] = useState<number>(1000); // Max budget limit

  // Sync state with URL when the URL changes (e.g. Back/Forward navigation)
  useEffect(() => {
    const cat = searchParams.get("category") || "";
    const th = searchParams.get("theme") || "";
    const q = searchParams.get("q") || "";
    setSelectedCategory(cat);
    setSelectedTheme(th);
    setSearchQuery(q);
  }, [searchParams]);

  // Available unique theme tags across all products
  const themes = useMemo(() => {
    const allTags = new Set<string>();
    initialProducts.forEach((p) => {
      p.theme_tags?.forEach((t) => allTags.add(t));
    });
    // Ensure core themes are always present in options
    allTags.add("Trail Reading");
    allTags.add("Survival");
    allTags.add("Deep Woods");
    return Array.from(allTags).filter(Boolean);
  }, [initialProducts]);

  // Max price of all products to bound the price slider
  const maxPrice = useMemo(() => {
    if (initialProducts.length === 0) return 1000;
    return Math.max(...initialProducts.map((p) => Number(p.price)), 100);
  }, [initialProducts]);

  useEffect(() => {
    if (maxPrice > 100) {
      setPriceRange(Math.ceil(maxPrice));
    }
  }, [maxPrice]);

  // In-memory Filter Logic (Zero network delay)
  const filteredProducts = useMemo(() => {
    return initialProducts.filter((product) => {
      // Category Filter
      if (selectedCategory) {
        const catObj = categories.find((c) => c.slug === selectedCategory || c.id === selectedCategory);
        if (catObj && product.category_id !== catObj.id) return false;
      }

      // Theme Tag Filter
      if (selectedTheme) {
        if (!product.theme_tags || !product.theme_tags.includes(selectedTheme)) {
          return false;
        }
      }

      // Search Query Filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = product.title.toLowerCase().includes(query);
        const matchesDesc = product.description?.toLowerCase().includes(query) || false;
        if (!matchesTitle && !matchesDesc) return false;
      }

      // Price filter
      if (Number(product.price) > priceRange) {
        return false;
      }

      return true;
    });
  }, [initialProducts, categories, selectedCategory, selectedTheme, searchQuery, priceRange]);

  // Update URL search parameters without page reload (non-flicker)
  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(window.location.search);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    // Update state immediately
    if (key === "category") setSelectedCategory(value);
    if (key === "theme") setSelectedTheme(value);
    if (key === "q") setSearchQuery(value);

    // Replace browser history state silently
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, "", newUrl);
  };

  const handleClearFilters = () => {
    setSelectedCategory("");
    setSelectedTheme("");
    setSearchQuery("");
    setPriceRange(Math.ceil(maxPrice));
    router.replace("/products", { scroll: false });
  };

  return (
    <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12 flex-1 flex flex-col md:flex-row gap-8">
      {/* Sidebar Filter Control */}
      <aside className="w-full md:w-64 flex-shrink-0 space-y-8 bg-[#0B132B]/50 p-6 border border-gold/10">
        <div className="flex items-center justify-between pb-4 border-b border-gold/10">
          <h2 className="font-serif text-lg font-bold text-gold uppercase tracking-wider">Filters</h2>
          <button
            onClick={handleClearFilters}
            className="text-xs text-cream/50 hover:text-gold transition-luxury cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* Search */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-widest text-cream/70 font-semibold">Search</label>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => updateFilters("q", e.target.value)}
              placeholder="Search items..."
              className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
            />
            {searchQuery && (
              <button
                onClick={() => updateFilters("q", "")}
                className="absolute right-3 top-3 text-cream/40 hover:text-cream transition-luxury"
              >
                &times;
              </button>
            )}
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-widest text-cream/70 font-semibold">Categories</label>
          <div className="space-y-1.5">
            <button
              onClick={() => updateFilters("category", "")}
              className={`w-full text-left text-sm py-1.5 px-2.5 rounded transition-luxury cursor-pointer ${
                selectedCategory === ""
                  ? "bg-gold/10 text-gold font-semibold"
                  : "text-cream/75 hover:text-gold hover:bg-gold/5"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => updateFilters("category", cat.slug)}
                className={`w-full text-left text-sm py-1.5 px-2.5 rounded transition-luxury cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "bg-gold/10 text-gold font-semibold"
                    : "text-cream/75 hover:text-gold hover:bg-gold/5"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Themes */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-widest text-cream/70 font-semibold">Boutique Themes</label>
          <div className="space-y-1.5">
            <button
              onClick={() => updateFilters("theme", "")}
              className={`w-full text-left text-sm py-1.5 px-2.5 rounded transition-luxury cursor-pointer ${
                selectedTheme === ""
                  ? "bg-gold/10 text-gold font-semibold"
                  : "text-cream/75 hover:text-gold hover:bg-gold/5"
              }`}
            >
              All Themes
            </button>
            {themes.map((theme) => (
              <button
                key={theme}
                onClick={() => updateFilters("theme", theme)}
                className={`w-full text-left text-sm py-1.5 px-2.5 rounded transition-luxury cursor-pointer ${
                  selectedTheme === theme
                    ? "bg-gold/10 text-gold font-semibold"
                    : "text-cream/75 hover:text-gold hover:bg-gold/5"
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>

        {/* Price filter slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs uppercase tracking-widest text-cream/70 font-semibold">
            <span>Max Price</span>
            <span className="text-gold font-mono">${priceRange}</span>
          </div>
          <input
            type="range"
            min="0"
            max={Math.ceil(maxPrice)}
            value={priceRange}
            onChange={(e) => setPriceRange(Number(e.target.value))}
            className="w-full accent-gold bg-[#050B14] cursor-pointer"
          />
        </div>
      </aside>

      {/* Main Grid View */}
      <main className="flex-1 space-y-8">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-widest text-cream/50">
            Showing {filteredProducts.length} of {initialProducts.length} products
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="border border-gold/10 bg-[#0B132B]/20 py-24 text-center space-y-4">
            <svg
              className="w-12 h-12 text-gold/40 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <h3 className="font-serif text-lg text-cream">No Boutique Items Found</h3>
            <p className="text-sm text-cream/50 max-w-sm mx-auto">
              We couldn't find any products matching those parameters. Try refining your selections.
            </p>
            <button
              onClick={handleClearFilters}
              className="px-6 py-2.5 border border-gold/30 hover:border-gold hover:bg-gold/5 text-gold text-xs uppercase tracking-widest transition-luxury"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const mainImage = product.images?.[0] || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400";
              const catObj = categories.find((c) => c.id === product.category_id);

              return (
                <div
                  key={product.id}
                  className="border border-gold/10 bg-[#0B132B]/10 hover:bg-[#0B132B]/35 hover:border-gold/30 transition-luxury flex flex-col justify-between group overflow-hidden"
                >
                  <Link href={`/products/${product.slug}`} className="block flex-1">
                    {/* Image Box */}
                    <div className="aspect-[4/5] bg-black/40 relative overflow-hidden flex items-center justify-center border-b border-gold/10">
                      <Image
                        src={mainImage}
                        alt={product.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
                        priority={true}
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      {product.stock === 0 && (
                        <div className="absolute inset-0 bg-[#050B14]/80 flex items-center justify-center">
                          <span className="border border-gold/40 px-4 py-1.5 text-xs uppercase tracking-widest text-gold font-bold">
                            Sold Out
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Metadata Box */}
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-gold">
                        <span>{catObj ? catObj.name : "Exclusive"}</span>
                        <span>{product.stock > 0 ? `${product.stock} in stock` : "Unavailable"}</span>
                      </div>

                      <h3 className="font-serif text-lg font-bold text-cream group-hover:text-gold transition-colors line-clamp-1">
                        {product.title}
                      </h3>

                      {product.theme_tags && product.theme_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {product.theme_tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="text-[9px] bg-gold/5 border border-gold/10 px-2 py-0.5 rounded-full text-cream/70"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="text-xs text-cream/60 line-clamp-2 leading-relaxed font-light">
                        {product.description || "An exclusive catalog offering of rare quality, designed for deep exploration and refined minds."}
                      </p>
                    </div>
                  </Link>

                  {/* Purchase/View Link */}
                  <div className="px-6 pb-6 pt-2 border-t border-gold/5 flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-gold">${Number(product.price).toFixed(2)}</span>
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-xs uppercase tracking-widest text-cream font-bold hover:text-gold transition-luxury"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
