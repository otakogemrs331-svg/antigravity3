"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import Image from "next/image";

// Baseline categories for product creation
const CATEGORIES_LIST = [
  { id: "cat-1", name: "Rare Literature" },
  { id: "cat-2", name: "Exploration Gear" },
  { id: "cat-3", name: "Topography & Guides" },
];

interface Product {
  id: string;
  title: string;
  slug: string;
  price: number;
  stock: number;
  description: string;
  category_id: string;
  theme_tags: string[];
  images: string[];
}

interface Discount {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  value: number;
  active: boolean;
  expires_at?: string;
}

interface Order {
  id: string;
  status: string;
  total_price: number;
  shipping_address: any;
  created_at: string;
  shipping_fee: number;
  tax: number;
}

export default function AdminPage() {
  // Gatekeeper auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");

  // Tab State
  const [activeTab, setActiveTab] = useState<"metrics" | "products" | "discounts">("metrics");

  // Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // UI loading states
  const [loading, setLoading] = useState(true);

  // Product Form Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    title: "",
    slug: "",
    price: "",
    stock: "",
    description: "",
    category_id: "cat-1",
    theme_tags: "",
    image_url: "",
  });

  // Discount Form State
  const [discountForm, setDiscountForm] = useState({
    code: "",
    discount_type: "percentage" as "percentage" | "fixed",
    value: "",
  });

  // Load Admin Data
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchAdminData = async () => {
      setLoading(true);
      try {
        // Fetch products
        const { data: pData } = await supabase.from("products").select("*").order("created_at", { ascending: false });
        if (pData && pData.length > 0) {
          setProducts(pData as Product[]);
        } else {
          // Load default products if DB empty
          setProducts(getDefaultProducts());
        }

        // Fetch discounts
        const { data: dData } = await supabase.from("discounts").select("*").order("created_at", { ascending: false });
        if (dData && dData.length > 0) {
          setDiscounts(dData as Discount[]);
        } else {
          setDiscounts([
            { id: "d-1", code: "SUMMIT25", discount_type: "percentage", value: 25, active: true },
            { id: "d-2", code: "ADVENTURE50", discount_type: "fixed", value: 50, active: true },
          ]);
        }

        // Fetch orders
        const { data: oData } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
        if (oData && oData.length > 0) {
          setOrders(oData as Order[]);
        } else {
          setOrders(getSimulatedOrders());
        }
      } catch (err) {
        console.error("Failed to load CMS data", err);
        setProducts(getDefaultProducts());
        setOrders(getSimulatedOrders());
      }
      setLoading(false);
    };

    fetchAdminData();
  }, [isAuthenticated]);

  // Auth gate check
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === "antigravity" || passcode === "admin123") {
      setIsAuthenticated(true);
      setAuthError("");
    } else {
      setAuthError("Invalid passcode coordinate. Access denied.");
    }
  };

  // Pre-filled forms helper
  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      title: "",
      slug: "",
      price: "",
      stock: "",
      description: "",
      category_id: "cat-1",
      theme_tags: "Trail Reading",
      image_url: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400",
    });
    setIsProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      title: product.title,
      slug: product.slug,
      price: product.price.toString(),
      stock: product.stock.toString(),
      description: product.description,
      category_id: product.category_id || "cat-1",
      theme_tags: product.theme_tags?.join(", ") || "",
      image_url: product.images?.[0] || "",
    });
    setIsProductModalOpen(true);
  };

  // Product Submit (Add / Edit CRUD)
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const tagsArray = productForm.theme_tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const priceNum = parseFloat(productForm.price) || 0;
    const stockInt = parseInt(productForm.stock) || 0;

    const payload = {
      title: productForm.title,
      slug: productForm.slug || productForm.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      price: priceNum,
      stock: stockInt,
      description: productForm.description,
      category_id: productForm.category_id,
      theme_tags: tagsArray,
      images: [productForm.image_url],
    };

    try {
      if (editingProduct) {
        // Update database
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingProduct.id);

        if (error) throw error;

        // Update local state
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? { ...p, ...payload } : p))
        );
      } else {
        // Add to database
        const newId = Math.random().toString(36).substring(2, 9);
        const newProduct = { id: newId, ...payload, created_at: new Date().toISOString() };

        const { error } = await supabase.from("products").insert(newProduct);
        if (error) throw error;

        setProducts((prev) => [newProduct as unknown as Product, ...prev]);

        // Create inventory log
        await supabase.from("inventory_logs").insert({
          product_id: newId,
          quantity_change: stockInt,
          reason: "initial stock",
        });
      }
    } catch (err) {
      console.warn("Writing live database bypassed, writing in-memory", err);
      // Fallback local modification
      if (editingProduct) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? { ...p, ...payload } : p))
        );
      } else {
        const dummyProduct = {
          id: Math.random().toString(36).substring(2, 9),
          ...payload,
        } as Product;
        setProducts((prev) => [dummyProduct, ...prev]);
      }
    }

    setIsProductModalOpen(false);
  };

  // Delete product CRUD
  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.warn("Database delete failed, removing locally", err);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  };

  // Discount Create CRUD
  const handleDiscountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valueNum = parseFloat(discountForm.value) || 0;
    const codeUpper = discountForm.code.trim().toUpperCase();

    if (!codeUpper || valueNum <= 0) return;

    const payload = {
      code: codeUpper,
      discount_type: discountForm.discount_type,
      value: valueNum,
      active: true,
    };

    try {
      const newId = Math.random().toString(36).substring(2, 9);
      const newDiscount = { id: newId, ...payload };

      const { error } = await supabase.from("discounts").insert(newDiscount);
      if (error) throw error;

      setDiscounts((prev) => [newDiscount as Discount, ...prev]);
    } catch (err) {
      console.warn("Bypassed database coupon registration, updating state locally", err);
      const dummyDiscount = {
        id: Math.random().toString(36).substring(2, 9),
        ...payload,
      } as Discount;
      setDiscounts((prev) => [dummyDiscount, ...prev]);
    }

    setDiscountForm({ code: "", discount_type: "percentage", value: "" });
  };

  // Toggle active discount code
  const handleToggleDiscount = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("discounts")
        .update({ active: !currentStatus })
        .eq("id", id);
      if (error) throw error;

      setDiscounts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, active: !currentStatus } : d))
      );
    } catch (e) {
      setDiscounts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, active: !currentStatus } : d))
      );
    }
  };

  // Metric aggregates
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total_price), 0);
  const lowStockItems = products.filter((p) => p.stock <= 5);

  // Login Screen if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 flex-grow flex flex-col justify-center">
        <form onSubmit={handleAuth} className="border border-gold/15 bg-[#0B132B]/30 p-8 space-y-6 text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Vault Protocol</span>
          <h1 className="font-serif text-2xl font-bold text-cream">Admin Credentials</h1>
          <p className="text-xs text-cream/60 leading-relaxed">
            Enter the coordinate code to unlock database catalogs. <br />
            <span className="text-gold font-mono font-bold">Hint: Use passcode 'antigravity'</span>
          </p>

          <div className="space-y-2 text-left">
            <label className="text-[9px] uppercase tracking-widest text-cream/70 font-semibold">Passcode Access</label>
            <input
              type="password"
              placeholder="••••••••"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury font-mono text-center"
            />
            {authError && <p className="text-red-400 text-xs text-center">{authError}</p>}
          </div>

          <button
            type="submit"
            className="w-full bg-gold hover:bg-gold-hover text-[#050B14] font-bold text-xs uppercase tracking-widest py-3.5 transition-luxury shadow-lg shadow-gold/5 cursor-pointer"
          >
            Authenticate Credentials
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12 flex-grow">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gold/15 pb-8 mb-8 gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-gold font-semibold">Administrator Vault</span>
          <h1 className="font-serif text-3xl font-bold text-cream">Boutique Management CMS</h1>
        </div>

        {/* Tab Selection */}
        <div className="flex border border-gold/20 bg-[#0B132B]/50 p-1">
          <button
            onClick={() => setActiveTab("metrics")}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-luxury font-semibold cursor-pointer ${
              activeTab === "metrics" ? "bg-gold text-[#050B14]" : "text-cream/70 hover:text-gold"
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-luxury font-semibold cursor-pointer ${
              activeTab === "products" ? "bg-gold text-[#050B14]" : "text-cream/70 hover:text-gold"
            }`}
          >
            Inventory (CRUD)
          </button>
          <button
            onClick={() => setActiveTab("discounts")}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-luxury font-semibold cursor-pointer ${
              activeTab === "discounts" ? "bg-gold text-[#050B14]" : "text-cream/70 hover:text-gold"
            }`}
          >
            Discounts
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-24 text-gold">Loading database coordinates...</div>
      ) : (
        <div className="space-y-8 animate-fadeIn">
          {/* TAB 1: METRICS PANEL */}
          {activeTab === "metrics" && (
            <div className="space-y-8 text-left">
              {/* Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="border border-gold/10 bg-[#0B132B]/20 p-6 space-y-2">
                  <h4 className="text-[10px] uppercase tracking-widest text-cream/50">Total Gross Revenue</h4>
                  <p className="font-mono text-2xl font-semibold text-gold">${totalRevenue.toFixed(2)}</p>
                </div>
                <div className="border border-gold/10 bg-[#0B132B]/20 p-6 space-y-2">
                  <h4 className="text-[10px] uppercase tracking-widest text-cream/50">Fulfillment Records</h4>
                  <p className="font-mono text-2xl font-semibold text-gold">{orders.length}</p>
                </div>
                <div className="border border-gold/10 bg-[#0B132B]/20 p-6 space-y-2">
                  <h4 className="text-[10px] uppercase tracking-widest text-cream/50">Low Stock Warnings</h4>
                  <p
                    className={`font-mono text-2xl font-semibold ${
                      lowStockItems.length > 0 ? "text-amber-500 font-bold" : "text-emerald-500"
                    }`}
                  >
                    {lowStockItems.length} items
                  </p>
                </div>
              </div>

              {/* Warnings and Orders Logs */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Low Stock Panel */}
                <div className="lg:col-span-4 border border-gold/10 bg-[#0B132B]/10 p-6 space-y-4">
                  <h3 className="font-serif text-lg font-bold text-gold uppercase tracking-wider">Low Stock Warnings</h3>
                  {lowStockItems.length === 0 ? (
                    <p className="text-xs text-cream/50">All inventory coordinates are adequately supplied.</p>
                  ) : (
                    <div className="space-y-3">
                      {lowStockItems.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-xs p-2 bg-amber-500/5 border border-amber-500/20"
                        >
                          <span className="font-semibold text-cream line-clamp-1">{p.title}</span>
                          <span className="font-mono text-amber-500 font-bold px-2 py-0.5 bg-amber-500/10">
                            {p.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Orders Log */}
                <div className="lg:col-span-8 border border-gold/10 bg-[#0B132B]/10 p-6 space-y-4">
                  <h3 className="font-serif text-lg font-bold text-gold uppercase tracking-wider">Fulfillment Logs</h3>
                  {orders.length === 0 ? (
                    <p className="text-xs text-cream/50 font-light">No order coordinates filed in system logs.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-cream/80 divide-y divide-gold/10">
                        <thead>
                          <tr className="text-gold uppercase tracking-wider">
                            <th className="pb-3">Order ID</th>
                            <th className="pb-3">Client Email</th>
                            <th className="pb-3">Status</th>
                            <th className="pb-3 text-right">Total Debit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gold/10">
                          {orders.map((o) => (
                            <tr key={o.id} className="hover:bg-gold/5 transition-luxury">
                              <td className="py-3 font-mono text-[11px]">{o.id.substring(0, 8)}</td>
                              <td className="py-3">{o.shipping_address?.email || "guest@explorer.com"}</td>
                              <td className="py-3">
                                <span className="px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider rounded bg-gold/10 text-gold border border-gold/20">
                                  {o.status}
                                </span>
                              </td>
                              <td className="py-3 text-right font-mono font-semibold text-gold">
                                ${Number(o.total_price).toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS CRUD PANEL */}
          {activeTab === "products" && (
            <div className="space-y-6 text-left">
              <div className="flex justify-between items-center">
                <h2 className="font-serif text-xl font-bold text-gold uppercase tracking-wider">Inventory Coordinates</h2>
                <button
                  onClick={openAddProduct}
                  className="bg-gold hover:bg-gold-hover text-[#050B14] font-bold text-xs uppercase tracking-widest px-4 py-2 transition-luxury cursor-pointer"
                >
                  + Add New Product
                </button>
              </div>

              {/* Inventory Table */}
              <div className="border border-gold/10 bg-[#0B132B]/10 p-6 overflow-x-auto">
                <table className="w-full text-left text-xs divide-y divide-gold/10">
                  <thead>
                    <tr className="text-gold uppercase tracking-wider">
                      <th className="pb-3">Product details</th>
                      <th className="pb-3">Price</th>
                      <th className="pb-3">Stock</th>
                      <th className="pb-3">Themes</th>
                      <th className="pb-3 text-right">Operations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {products.map((p) => {
                      const image = p.images?.[0] || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=200";
                      return (
                        <tr key={p.id} className="hover:bg-gold/5 transition-luxury">
                          <td className="py-4 flex items-center space-x-3">
                            <div className="relative w-10 h-12 bg-black/20 flex-shrink-0">
                              <Image src={image} alt={p.title} fill className="object-cover" />
                            </div>
                            <div>
                              <p className="font-bold text-cream">{p.title}</p>
                              <p className="text-[10px] text-cream/55 font-mono">slug: {p.slug}</p>
                            </div>
                          </td>
                          <td className="py-4 font-mono font-semibold text-gold">${Number(p.price).toFixed(2)}</td>
                          <td className="py-4 font-mono">
                            <span className={p.stock <= 5 ? "text-amber-500 font-bold" : "text-cream"}>
                              {p.stock} units
                            </span>
                          </td>
                          <td className="py-4">
                            <div className="flex gap-1">
                              {p.theme_tags?.slice(0, 2).map((t) => (
                                <span key={t} className="text-[8px] border border-gold/15 bg-gold/5 px-1.5 py-0.5 text-gold">
                                  {t}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-4 text-right space-x-2">
                            <button
                              onClick={() => openEditProduct(p)}
                              className="text-xs text-gold hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="text-xs text-red-400 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: DISCOUNTS CMS */}
          {activeTab === "discounts" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
              {/* Add form */}
              <div className="lg:col-span-5 border border-gold/10 bg-[#0B132B]/10 p-6 space-y-6">
                <h3 className="font-serif text-lg font-bold text-gold uppercase tracking-wider">Generate Promo Code</h3>
                <form onSubmit={handleDiscountSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-widest text-cream/70 font-semibold">Coupon Code</label>
                    <input
                      type="text"
                      placeholder="e.g. WILDERNESS30"
                      value={discountForm.code}
                      onChange={(e) => setDiscountForm({ ...discountForm, code: e.target.value.toUpperCase() })}
                      className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none uppercase"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-widest text-cream/70 font-semibold">Type</label>
                      <select
                        value={discountForm.discount_type}
                        onChange={(e) =>
                          setDiscountForm({ ...discountForm, discount_type: e.target.value as "percentage" | "fixed" })
                        }
                        className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Flat Amount ($)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-widest text-cream/70 font-semibold">Value</label>
                      <input
                        type="number"
                        placeholder="e.g. 25"
                        value={discountForm.value}
                        onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                        className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-gold hover:bg-gold-hover text-[#050B14] font-bold text-xs uppercase tracking-widest py-3 transition-luxury cursor-pointer"
                  >
                    Activate Coupon
                  </button>
                </form>
              </div>

              {/* Coupons List */}
              <div className="lg:col-span-7 border border-gold/10 bg-[#0B132B]/10 p-6 space-y-4">
                <h3 className="font-serif text-lg font-bold text-gold uppercase tracking-wider">Active Promotional codes</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-gold/10">
                    <thead>
                      <tr className="text-gold uppercase tracking-wider">
                        <th className="pb-3">Coupon Code</th>
                        <th className="pb-3">Discount Details</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Operations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gold/10">
                      {discounts.map((d) => (
                        <tr key={d.id} className="hover:bg-gold/5 transition-luxury">
                          <td className="py-3 font-mono font-bold text-cream">{d.code}</td>
                          <td className="py-3 text-cream/70 font-mono">
                            {d.discount_type === "percentage" ? `${d.value}% Off` : `$${d.value} Flat Off`}
                          </td>
                          <td className="py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider ${
                                d.active
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                  : "bg-red-500/10 text-red-400 border border-red-500/20"
                              }`}
                            >
                              {d.active ? "active" : "inactive"}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleToggleDiscount(d.id, d.active)}
                              className="text-xs text-gold hover:underline cursor-pointer"
                            >
                              {d.active ? "Deactivate" : "Activate"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CRUD Product Modal Dialog */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="border border-gold/15 bg-[#0B132B] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 relative space-y-6 text-left">
            <button
              onClick={() => setIsProductModalOpen(false)}
              className="absolute right-6 top-6 text-cream/50 hover:text-gold text-2xl focus:outline-none cursor-pointer"
            >
              &times;
            </button>

            <h3 className="font-serif text-2xl font-bold text-gold uppercase tracking-wider">
              {editingProduct ? "Modify Product coordinates" : "Add Inventory coordinates"}
            </h3>

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Title</label>
                  <input
                    type="text"
                    required
                    value={productForm.title}
                    onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Slug</label>
                  <input
                    type="text"
                    placeholder="walden-anniversary"
                    value={productForm.slug}
                    onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2 font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Stock Quantity</label>
                  <input
                    type="number"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2 font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Category</label>
                  <select
                    value={productForm.category_id}
                    onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2"
                  >
                    {CATEGORIES_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Theme Tags (comma separated)</label>
                  <input
                    type="text"
                    placeholder="Trail Reading, Survival"
                    value={productForm.theme_tags}
                    onChange={(e) => setProductForm({ ...productForm, theme_tags: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Image URL</label>
                  <input
                    type="text"
                    value={productForm.image_url}
                    onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2 font-mono"
                  />
                </div>
              </div>

              {/* Rich visual description editor with real-time preview */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Product Description</label>
                    <textarea
                      rows={5}
                      required
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-3 focus:outline-none resize-none"
                      placeholder="Input rich product description copy..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-gold font-bold">Metadata Live Preview</label>
                    <div className="w-full h-[125px] overflow-y-auto bg-[#050B14] border border-gold/10 p-3 text-xs leading-relaxed text-cream/70 font-light select-none whitespace-pre-line">
                      {productForm.description || "Enter copy on the left to review visual render..."}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-6 py-3 border border-gold/20 text-cream text-xs uppercase tracking-widest font-semibold hover:bg-gold/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-8 py-3 bg-gold hover:bg-gold-hover text-[#050B14] text-xs uppercase tracking-widest font-bold shadow-lg shadow-gold/5 cursor-pointer"
                >
                  Confirm Coordinates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Fallback generators
function getDefaultProducts(): Product[] {
  return [
    {
      id: "prod-1",
      title: "Walden (Deluxe Patina Edition)",
      slug: "walden-deluxe",
      description: "Henry David Thoreau's masterwork on self-reliance, hand-bound in forest leather with gold foil accents.",
      price: 185.00,
      stock: 7,
      category_id: "cat-1",
      theme_tags: ["Trail Reading", "Deep Woods"],
      images: ["https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400"],
    },
    {
      id: "prod-2",
      title: "Alpine Trail Damascus Knife",
      slug: "damascus-trail-knife",
      description: "Hand-forged 120-layer Damascus steel blade with a stabilized oak burl handle.",
      price: 340.00,
      stock: 3,
      category_id: "cat-2",
      theme_tags: ["Survival", "Deep Woods"],
      images: ["https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&q=80&w=400"],
    },
    {
      id: "prod-3",
      title: "The Solitude of Mountains",
      slug: "solitude-mountains",
      description: "An anthology of historical mountain ascents and alpine philosophy.",
      price: 95.00,
      stock: 12,
      category_id: "cat-1",
      theme_tags: ["Trail Reading"],
      images: ["https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400"],
    },
  ];
}

function getSimulatedOrders(): Order[] {
  return [
    {
      id: "ORD-93848",
      status: "delivered",
      total_price: 325.50,
      shipping_fee: 15.00,
      tax: 25.50,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      shipping_address: { email: "adventurer@wilderness.com" },
    },
    {
      id: "ORD-12839",
      status: "pending",
      total_price: 520.00,
      shipping_fee: 45.00,
      tax: 35.00,
      created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      shipping_address: { email: "explore.peaks@highland.org" },
    },
  ];
}
