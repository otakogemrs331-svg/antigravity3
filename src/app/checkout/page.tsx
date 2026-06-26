"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/lib/supabase";

// Pre-defined boutique coupon codes for simulation
const VALID_COUPONS: { [key: string]: { type: "percentage" | "fixed"; value: number } } = {
  SUMMIT25: { type: "percentage", value: 25 }, // 25% off
  ADVENTURE50: { type: "fixed", value: 50 },  // $50 flat off
  TRAIL10: { type: "percentage", value: 10 },   // 10% off
};

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartTotal, clearCart, updateQuantity, removeFromCart } = useCart();

  // Step state: 'details' -> 'payment' -> 'review'
  const [step, setStep] = useState<"details" | "payment" | "review">("details");

  // Shipping Form State
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    address: "",
    city: "",
    region: "standard", // standard, alpine, international
    zipCode: "",
    phone: "",
    shippingMethod: "standard", // standard, express
  });

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [activeCoupon, setActiveCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");

  // Card details state
  const [cardData, setCardData] = useState({
    number: "",
    name: "",
    expiry: "",
    cvv: "",
  });

  // Error validations
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Redirect if cart is empty (only if we're not already loading or showing success)
  useEffect(() => {
    if (cart.length === 0 && step !== "review") {
      // In a real app we'd redirect. Let's keep it user friendly.
    }
  }, [cart, step]);

  // Dynamic calculations based on state inputs
  const shippingFee = useMemo(() => {
    let fee = 0;
    // Alpine/remote surcharge
    if (formData.region === "alpine") {
      fee += 45; // Alpine Trail Surcharge
    } else if (formData.region === "international") {
      fee += 65; // International Shipping
    } else {
      fee += 15; // Domestic Standard
    }

    if (formData.shippingMethod === "express") {
      fee += 25; // Express Wilderness Courier surcharge
    }
    return fee;
  }, [formData.region, formData.shippingMethod]);

  const tax = useMemo(() => {
    return Number((cartTotal * 0.085).toFixed(2)); // 8.5% luxury goods tax
  }, [cartTotal]);

  const discountAmount = useMemo(() => {
    if (!activeCoupon) return 0;
    const rule = VALID_COUPONS[activeCoupon];
    if (!rule) return 0;

    if (rule.type === "percentage") {
      return Number(((cartTotal * rule.value) / 100).toFixed(2));
    } else {
      return Math.min(rule.value, cartTotal);
    }
  }, [activeCoupon, cartTotal]);

  const orderTotal = useMemo(() => {
    return Math.max(0, cartTotal - discountAmount + shippingFee + tax);
  }, [cartTotal, discountAmount, shippingFee, tax]);

  // Validate coupon code
  const handleApplyCoupon = async () => {
    setCouponError("");
    const normalizedCode = couponInput.trim().toUpperCase();

    // 1. Check live database first if URL is configured
    try {
      const { data, error } = await supabase
        .from("discounts")
        .select("*")
        .eq("code", normalizedCode)
        .eq("active", true)
        .single();

      if (data) {
        setActiveCoupon(data.code);
        // Make sure database structure is matched
        VALID_COUPONS[data.code] = {
          type: data.discount_type as "percentage" | "fixed",
          value: Number(data.value),
        };
        setCouponInput("");
        return;
      }
    } catch (e) {
      // Database not seeded yet, fall back to predefined local codes
    }

    // 2. Predefined coupon codes
    if (VALID_COUPONS[normalizedCode]) {
      setActiveCoupon(normalizedCode);
      setCouponInput("");
    } else {
      setCouponError("Invalid discount code. Try SUMMIT25 or ADVENTURE50.");
    }
  };

  const handleRemoveCoupon = () => {
    setActiveCoupon(null);
  };

  // Input sanitization and validators
  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) errors.fullName = "Name is required";
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) errors.email = "Valid email is required";
    if (!formData.address.trim()) errors.address = "Address is required";
    if (!formData.city.trim()) errors.city = "City is required";
    if (!formData.zipCode.trim()) errors.zipCode = "Zip code is required";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (step === "details") {
      if (validateForm()) {
        setStep("payment");
      }
    } else if (step === "payment") {
      if (cardData.number.length >= 12 && cardData.cvv.length >= 3) {
        setStep("review");
      } else {
        setFormErrors({ card: "Please enter valid simulated card details." });
      }
    }
  };

  const handlePlaceOrder = async () => {
    setIsSubmitting(true);

    try {
      const orderId = Math.random().toString(36).substring(2, 11).toUpperCase();

      // Attempt to save order live into Supabase
      try {
        const orderPayload = {
          status: "pending",
          total_price: orderTotal,
          shipping_fee: shippingFee,
          tax: tax,
          discount_code: activeCoupon,
          shipping_address: {
            name: formData.fullName,
            email: formData.email,
            address: formData.address,
            city: formData.city,
            region: formData.region,
            zipCode: formData.zipCode,
          },
        };

        const { data: orderData } = await supabase
          .from("orders")
          .insert(orderPayload)
          .select()
          .single();

        if (orderData && cart.length > 0) {
          // Insert items
          const itemsPayload = cart.map((item) => ({
            order_id: orderData.id,
            product_id: item.product.id,
            quantity: item.quantity,
            price: item.product.price,
          }));
          await supabase.from("order_items").insert(itemsPayload);

          // Update inventory logs
          const logPayload = cart.map((item) => ({
            product_id: item.product.id,
            quantity_change: -item.quantity,
            reason: "sale",
          }));
          await supabase.from("inventory_logs").insert(logPayload);
        }
      } catch (dbError) {
        console.warn("Could not record order to Supabase database, executing client simulator only", dbError);
      }

      // Store in session storage for the confirmation screen
      sessionStorage.setItem(
        "last_order",
        JSON.stringify({
          orderId,
          email: formData.email,
          fullName: formData.fullName,
          address: `${formData.address}, ${formData.city}, ${formData.zipCode}`,
          total: orderTotal,
          items: cart.map(item => ({ title: item.product.title, quantity: item.quantity, price: item.product.price })),
        })
      );

      // Simulate network request
      setTimeout(() => {
        clearCart();
        setIsSubmitting(false);
        router.push("/checkout/success");
      }, 1500);
    } catch (e) {
      console.error(e);
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-6">
        <svg
          className="w-16 h-16 text-gold/40 mx-auto"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
          />
        </svg>
        <h2 className="font-serif text-3xl text-cream font-bold">Your Cart is Empty</h2>
        <p className="text-sm text-cream/60">
          Before seeking checkout coordinates, you must select items from the boutique collections.
        </p>
        <Link
          href="/products"
          className="inline-block bg-gold hover:bg-gold-hover text-[#050B14] font-semibold text-xs uppercase tracking-widest px-8 py-3.5 transition-luxury"
        >
          Browse Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 flex-grow">
      <div className="border-b border-gold/15 pb-8 mb-12 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-gold font-semibold">Secure checkout</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream">Order Coordinates</h1>
        </div>
        {/* Step indicators */}
        <div className="flex items-center space-x-4 text-xs uppercase tracking-widest">
          <span className={step === "details" ? "text-gold font-bold" : "text-cream/50"}>01. Shipping</span>
          <span className="text-gold/30">/</span>
          <span className={step === "payment" ? "text-gold font-bold" : "text-cream/50"}>02. Payment</span>
          <span className="text-gold/30">/</span>
          <span className={step === "review" ? "text-gold font-bold" : "text-cream/50"}>03. Review</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Checkout Form */}
        <div className="lg:col-span-7 bg-[#0B132B]/30 border border-gold/10 p-8 space-y-8">
          {step === "details" && (
            <div className="space-y-6">
              <h2 className="font-serif text-xl font-bold text-gold uppercase tracking-wider">Shipping Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
                  />
                  {formErrors.fullName && <p className="text-red-400 text-xs">{formErrors.fullName}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
                  />
                  {formErrors.email && <p className="text-red-400 text-xs">{formErrors.email}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Street Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
                />
                {formErrors.address && <p className="text-red-400 text-xs">{formErrors.address}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
                  />
                  {formErrors.city && <p className="text-red-400 text-xs">{formErrors.city}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Territory/Location</label>
                  <select
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury cursor-pointer"
                  >
                    <option value="standard">Standard Domestic US</option>
                    <option value="alpine">Alpine Remote Trail (AK, HI, Rockies)</option>
                    <option value="international">Global International Transit</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Zip Code</label>
                  <input
                    type="text"
                    value={formData.zipCode}
                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
                  />
                  {formErrors.zipCode && <p className="text-red-400 text-xs">{formErrors.zipCode}</p>}
                </div>
              </div>

              {/* Shipping Method */}
              <div className="space-y-3 pt-4 border-t border-gold/10">
                <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Wilderness Shipping Method</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="border border-gold/20 p-4 flex items-center justify-between cursor-pointer hover:bg-gold/5 transition-luxury">
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        value="standard"
                        checked={formData.shippingMethod === "standard"}
                        onChange={() => setFormData({ ...formData, shippingMethod: "standard" })}
                        className="accent-gold"
                      />
                      <div className="text-left">
                        <p className="text-xs uppercase tracking-wider font-semibold text-cream">Standard Courier</p>
                        <p className="text-[10px] text-cream/50">Delivery in 5-7 Trail Days</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-gold">
                      {formData.region === "alpine" ? "$45.00" : formData.region === "international" ? "$65.00" : "$15.00"}
                    </span>
                  </label>

                  <label className="border border-gold/20 p-4 flex items-center justify-between cursor-pointer hover:bg-gold/5 transition-luxury">
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        value="express"
                        checked={formData.shippingMethod === "express"}
                        onChange={() => setFormData({ ...formData, shippingMethod: "express" })}
                        className="accent-gold"
                      />
                      <div className="text-left">
                        <p className="text-xs uppercase tracking-wider font-semibold text-cream">Wilderness Express</p>
                        <p className="text-[10px] text-cream/50">Expedited Peak Transit (2-3 Days)</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-gold">
                      {formData.region === "alpine" ? "$70.00" : formData.region === "international" ? "$90.00" : "$40.00"}
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={handleNextStep}
                  className="w-full bg-gold hover:bg-gold-hover text-[#050B14] font-semibold text-xs uppercase tracking-widest py-4 transition-luxury shadow-lg shadow-gold/5"
                >
                  Proceed to Payment coordinates
                </button>
              </div>
            </div>
          )}

          {step === "payment" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center pb-2 border-b border-gold/10">
                <h2 className="font-serif text-xl font-bold text-gold uppercase tracking-wider">Simulated Payment</h2>
                <button
                  onClick={() => setStep("details")}
                  className="text-xs text-cream/50 hover:text-gold transition-luxury cursor-pointer"
                >
                  ← Edit Address
                </button>
              </div>

              <div className="bg-[#050B14] border border-gold/20 p-6 rounded text-left space-y-4 max-w-md mx-auto">
                <div className="flex justify-between items-start">
                  <span className="font-serif text-lg tracking-[0.2em] font-semibold text-gold">Antigravity Card</span>
                  <div className="w-8 h-5 bg-gold/20 rounded-md" />
                </div>
                <div className="h-10" />
                <div className="font-mono tracking-widest text-lg text-cream">
                  {cardData.number ? cardData.number.replace(/(\d{4})/g, "$1 ").trim() : "•••• •••• •••• ••••"}
                </div>
                <div className="flex justify-between text-[10px] uppercase tracking-widest text-cream/60">
                  <div>
                    <p className="text-[8px] text-gold font-semibold">Card Holder</p>
                    <p>{cardData.name || "YOUR NAME"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] text-gold font-semibold">Expires</p>
                    <p>{cardData.expiry || "MM/YY"}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Cardholder Name</label>
                  <input
                    type="text"
                    placeholder="Enter name on card"
                    value={cardData.name}
                    onChange={(e) => setCardData({ ...cardData, name: e.target.value.toUpperCase() })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Card Number</label>
                  <input
                    type="text"
                    placeholder="4000123456789010"
                    maxLength={16}
                    value={cardData.number}
                    onChange={(e) => setCardData({ ...cardData, number: e.target.value.replace(/\D/g, "") })}
                    className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">Expiry Date</label>
                    <input
                      type="text"
                      placeholder="MM/YY"
                      maxLength={5}
                      value={cardData.expiry}
                      onChange={(e) => {
                        let val = e.target.value.replace(/\D/g, "");
                        if (val.length > 2) {
                          val = val.substring(0, 2) + "/" + val.substring(2, 4);
                        }
                        setCardData({ ...cardData, expiry: val });
                      }}
                      className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury font-mono"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold">CVV Code</label>
                    <input
                      type="password"
                      placeholder="•••"
                      maxLength={3}
                      value={cardData.cvv}
                      onChange={(e) => setCardData({ ...cardData, cvv: e.target.value.replace(/\D/g, "") })}
                      className="w-full bg-[#050B14] border border-gold/20 focus:border-gold text-sm text-cream px-4 py-2.5 focus:outline-none transition-luxury font-mono"
                    />
                  </div>
                </div>
                {formErrors.card && <p className="text-red-400 text-xs">{formErrors.card}</p>}
              </div>

              <div className="pt-6">
                <button
                  onClick={handleNextStep}
                  className="w-full bg-gold hover:bg-gold-hover text-[#050B14] font-semibold text-xs uppercase tracking-widest py-4 transition-luxury"
                >
                  Verify Final Coordinates
                </button>
              </div>
            </div>
          )}

          {step === "review" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center pb-2 border-b border-gold/10">
                <h2 className="font-serif text-xl font-bold text-gold uppercase tracking-wider">Order Verification</h2>
                <button
                  onClick={() => setStep("payment")}
                  className="text-xs text-cream/50 hover:text-gold transition-luxury cursor-pointer"
                >
                  ← Edit Card
                </button>
              </div>

              <div className="space-y-4 text-sm text-left">
                <div className="border border-gold/10 p-6 bg-[#050B14]/40 space-y-4">
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold">Fulfillment Target</h4>
                    <p className="text-cream mt-1 font-semibold">{formData.fullName}</p>
                    <p className="text-cream/70 text-xs">{formData.address}, {formData.city}, {formData.zipCode}</p>
                  </div>
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold">Contact Coordinates</h4>
                    <p className="text-cream/70 text-xs">{formData.email}</p>
                  </div>
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold">Method</h4>
                    <p className="text-cream/70 text-xs">
                      {formData.shippingMethod === "express" ? "Wilderness Express Courier" : "Standard Trail Courier"}
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-xs text-amber-500/90 leading-relaxed">
                  ⚠️ <strong>Simulation Notice:</strong> This is a secure sandbox checkout. No real financial credentials are captured or processed.
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={handlePlaceOrder}
                  disabled={isSubmitting}
                  className="w-full bg-gold hover:bg-gold-hover text-[#050B14] font-bold text-xs uppercase tracking-widest py-4 transition-luxury flex items-center justify-center space-x-2"
                >
                  {isSubmitting ? (
                    <>
                      <span>Compiling Coordinates...</span>
                    </>
                  ) : (
                    <span>Confirm & Process Order</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Summary */}
        <div className="lg:col-span-5 space-y-8">
          <div className="border border-gold/15 bg-[#0B132B]/20 p-8 space-y-6">
            <h2 className="font-serif text-xl font-bold text-gold uppercase tracking-wider">Cart Summary</h2>

            {/* Cart items list */}
            <div className="divide-y divide-gold/10 max-h-72 overflow-y-auto pr-2">
              {cart.map((item) => (
                <div key={item.product.id} className="py-4 flex gap-4 text-left">
                  <div className="w-16 h-20 relative bg-black/20 flex-shrink-0">
                    <Image
                      src={item.product.images?.[0] || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=200"}
                      alt={item.product.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-grow flex flex-col justify-between">
                    <div>
                      <h4 className="text-xs uppercase tracking-wider font-semibold text-cream line-clamp-1">
                        {item.product.title}
                      </h4>
                      <div className="flex items-center space-x-2 mt-1.5">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="text-[10px] bg-gold/5 border border-gold/20 px-1.5 text-cream/70 hover:text-gold"
                        >
                          -
                        </button>
                        <span className="text-xs font-mono font-semibold text-cream">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="text-[10px] bg-gold/5 border border-gold/20 px-1.5 text-cream/70 hover:text-gold"
                        >
                          +
                        </button>
                        <span className="text-[10px] text-cream/40">|</span>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-[10px] text-red-400 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-xs text-gold">${(item.product.price * item.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Discount Form */}
            <div className="pt-4 border-t border-gold/15 space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-cream/70 font-semibold block text-left">Discount Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Code (e.g. SUMMIT25)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="flex-1 bg-[#050B14] border border-gold/20 focus:border-gold text-xs text-cream px-3 py-2 focus:outline-none transition-luxury uppercase"
                />
                <button
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 border border-gold hover:bg-gold hover:text-[#050B14] text-gold text-xs font-bold uppercase tracking-wider transition-luxury cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-red-400 text-[10px] text-left">{couponError}</p>}
              {activeCoupon && (
                <div className="flex items-center justify-between text-xs bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded text-emerald-400">
                  <span>Coupon <strong>{activeCoupon}</strong> Applied</span>
                  <button onClick={handleRemoveCoupon} className="hover:text-white">&times;</button>
                </div>
              )}
            </div>

            {/* Calculations block */}
            <div className="pt-4 border-t border-gold/15 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-cream/60">Boutique Subtotal</span>
                <span className="font-mono text-cream font-medium">${cartTotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Boutique Discount</span>
                  <span className="font-mono font-medium">-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-cream/60">Alpine Trail Shipping</span>
                <span className="font-mono text-cream font-medium">${shippingFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cream/60">Luxury Goods Tax (8.5%)</span>
                <span className="font-mono text-cream font-medium">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-4 border-t border-gold/10 text-base font-bold text-gold">
                <span>Total coordinates</span>
                <span className="font-mono">${orderTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
