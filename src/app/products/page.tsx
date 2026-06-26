import { supabase } from "@/lib/supabase";
import ProductCatalog, { Product, Category } from "./ProductCatalog";

export const metadata = {
  title: "Boutique Collection",
  description: "Browse our hand-selected products combining outdoor utility with luxury literature.",
};

// Fallback data if database is empty/not configured
const FALLBACK_CATEGORIES: Category[] = [
  { id: "cat-1", name: "Rare Literature", slug: "literature", description: "First editions, fine print, and luxury reading." },
  { id: "cat-2", name: "Exploration Gear", slug: "gear", description: "High-end boutique tools for outdoor environments." },
  { id: "cat-3", name: "Topography & Guides", slug: "guides", description: "Exquisite hand-bound maps and detailed pathfinders." }
];

const FALLBACK_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    title: "Walden (Deluxe Patina Edition)",
    slug: "walden-deluxe",
    description: "Henry David Thoreau's masterwork on self-reliance, hand-bound in forest leather with gold foil accents. Heavy organic cotton pages.",
    price: 185.00,
    stock: 7,
    category_id: "cat-1",
    theme_tags: ["Trail Reading", "Deep Woods"],
    images: ["https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400"]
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
    images: ["https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&q=80&w=400"]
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
    images: ["https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400"]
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
    images: ["https://images.unsplash.com/photo-1508247967583-7d982ea00926?auto=format&fit=crop&q=80&w=400"]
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
    images: ["https://images.unsplash.com/photo-1478156671747-079694d21d5f?auto=format&fit=crop&q=80&w=400"]
  }
];

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  let products = FALLBACK_PRODUCTS;
  let categories = FALLBACK_CATEGORIES;

  try {
    // Attempt concurrent database fetches
    const [productsRes, categoriesRes] = await Promise.all([
      supabase.from("products").select("*").order("title"),
      supabase.from("categories").select("*").order("name"),
    ]);

    if (productsRes.data && productsRes.data.length > 0) {
      products = productsRes.data;
    }
    if (categoriesRes.data && categoriesRes.data.length > 0) {
      categories = categoriesRes.data;
    }
  } catch (error) {
    console.error("Failed to fetch live database records, loading fallback items", error);
  }

  return (
    <ProductCatalog
      initialProducts={products}
      categories={categories}
      initialSearchParams={resolvedSearchParams}
    />
  );
}
