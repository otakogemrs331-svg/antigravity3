import { supabase } from "@/lib/supabase";
import ProductDetailClient from "./ProductDetailClient";
import { notFound } from "next/navigation";
import { Metadata } from "next";

// Fallback data if database is empty/not configured
const FALLBACK_CATEGORIES = [
  { id: "cat-1", name: "Rare Literature", slug: "literature" },
  { id: "cat-2", name: "Exploration Gear", slug: "gear" },
  { id: "cat-3", name: "Topography & Guides", slug: "guides" }
];

const FALLBACK_PRODUCTS = [
  {
    id: "prod-1",
    title: "Walden (Deluxe Patina Edition)",
    slug: "walden-deluxe",
    description: "Henry David Thoreau's masterwork on self-reliance, hand-bound in forest leather with gold foil accents. Heavy organic cotton pages.",
    price: 185.00,
    stock: 7,
    category_id: "cat-1",
    theme_tags: ["Trail Reading", "Deep Woods"],
    images: ["https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=600"]
  },
  {
    id: "prod-2",
    title: "Alpine Trail Damascus Knife",
    slug: "damascus-trail-knife",
    description: "Hand-forged 120-layer Damascus steel blade with a stabilized oak burl handle. Includes custom hand-stitched leather sheath.",
    price: 340.00,
    stock: 3,
    category_id: "cat-2",
    theme_tags: ["Survival", "Deep Woods"],
    images: ["https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&q=80&w=600"]
  },
  {
    id: "prod-3",
    title: "The Solitude of Mountains",
    slug: "solitude-mountains",
    description: "An anthology of historical mountain ascents and alpine philosophy. Complete with detailed sketch plates of the Swiss Alps.",
    price: 95.00,
    stock: 12,
    category_id: "cat-1",
    theme_tags: ["Trail Reading"],
    images: ["https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600"]
  },
  {
    id: "prod-4",
    title: "Antigravity Brass Compass",
    slug: "antigravity-brass-compass",
    description: "Solid brass maritime pocket compass with custom gold topography engraving. Highly accurate liquid-dampened needle.",
    price: 125.00,
    stock: 15,
    category_id: "cat-2",
    theme_tags: ["Survival"],
    images: ["https://images.unsplash.com/photo-1508247967583-7d982ea00926?auto=format&fit=crop&q=80&w=600"]
  },
  {
    id: "prod-5",
    title: "Deep Forest Trail Log",
    slug: "deep-forest-trail-log",
    description: "Waterproof stone-paper notebook bound in oiled waxed canvas. Ideal for sketching wildlife and noting route bearings under heavy rain.",
    price: 45.00,
    stock: 22,
    category_id: "cat-3",
    theme_tags: ["Trail Reading", "Deep Woods"],
    images: ["https://images.unsplash.com/photo-1478156671747-079694d21d5f?auto=format&fit=crop&q=80&w=600"]
  }
];

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Fetch helper that handles live DB queries and fallbacks
async function getProductAndCategory(slug: string) {
  let product = null;
  let categoryName = "";

  try {
    const { data: pData } = await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .single();

    if (pData) {
      product = pData;
      if (pData.category_id) {
        const { data: cData } = await supabase
          .from("categories")
          .select("name")
          .eq("id", pData.category_id)
          .single();
        if (cData) categoryName = cData.name;
      }
    }
  } catch (error) {
    console.error("Database query error in products slug routing", error);
  }

  // Fallback if not found in database
  if (!product) {
    const fallbackProduct = FALLBACK_PRODUCTS.find((p) => p.slug === slug);
    if (fallbackProduct) {
      product = fallbackProduct;
      const cat = FALLBACK_CATEGORIES.find((c) => c.id === fallbackProduct.category_id);
      if (cat) categoryName = cat.name;
    }
  }

  return { product, categoryName };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const { product } = await getProductAndCategory(resolvedParams.slug);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  return {
    title: product.title,
    description: product.description || "An exclusive luxury outdoor boutique item.",
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { product, categoryName } = await getProductAndCategory(resolvedParams.slug);

  if (!product) {
    notFound();
  }

  return (
    <ProductDetailClient product={product} categoryName={categoryName} />
  );
}
