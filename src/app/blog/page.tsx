import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

export const metadata = {
  title: "Boutique Chronicles & Narratives",
  description: "Read trail narratives, gear guides, and nature meditations from the Antigravity journals.",
};

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  cover_image: string;
  published_at: string;
}

const FALLBACK_POSTS: Post[] = [
  {
    id: "post-1",
    title: "The Quiet of the Highlands: A Meditation on Solo Exploration",
    slug: "quiet-highlands",
    excerpt: "Venturing into high-altitude solitudes reveals a unique tranquility. In this chronicle, we explore the mental preparation required for solo trail journeys.",
    content: "Venturing into high-altitude solitudes...",
    cover_image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=600",
    published_at: "2026-06-24T12:00:00Z"
  },
  {
    id: "post-2",
    title: "Essential Gear Care: Preserving Leather and Steel on the Trail",
    slug: "essential-gear-care",
    excerpt: "High-end tools require meticulous upkeep. Discover the artisanal techniques for oiling burls and protecting Damascus carbon steel blades from trail moisture.",
    content: "A fine tool is a lifelong investment...",
    cover_image: "https://images.unsplash.com/photo-1478156671747-079694d21d5f?auto=format&fit=crop&q=80&w=600",
    published_at: "2026-06-20T10:30:00Z"
  },
  {
    id: "post-3",
    title: "An Explorer's Library: Five Books to Carry Into the Wilderness",
    slug: "explorers-library",
    excerpt: "A guide to the finest literature to accompany your next backcountry camp. From classic transcendentalism to modern geographical narratives.",
    content: "What makes a book suitable...",
    cover_image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600",
    published_at: "2026-06-15T08:15:00Z"
  }
];

export default async function BlogPage() {
  let posts = FALLBACK_POSTS;

  try {
    const { data } = await supabase
      .from("posts")
      .select("*")
      .order("published_at", { ascending: false });

    if (data && data.length > 0) {
      posts = data as Post[];
    }
  } catch (error) {
    console.error("Database query failed in blog posts index", error);
  }

  return (
    <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 flex-grow">
      <div className="border-b border-gold/15 pb-8 mb-12">
        <span className="text-xs uppercase tracking-widest text-gold font-semibold">Chronicles</span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-cream mt-2">Wilderness Journals</h1>
        <p className="text-sm text-cream/60 max-w-md mt-3 leading-relaxed font-light">
          Meditations, gear care strategies, and environmental essays curated by the Antigravity collective.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {posts.map((post) => {
          const dateString = new Date(post.published_at).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          });

          return (
            <article
              key={post.id}
              className="border border-gold/10 bg-[#0B132B]/10 hover:border-gold/30 hover:bg-[#0B132B]/30 transition-luxury flex flex-col group overflow-hidden"
            >
              <Link href={`/blog/${post.slug}`} className="block flex-1 flex flex-col justify-between">
                {/* Image */}
                <div className="relative aspect-[16/10] bg-black/40 overflow-hidden border-b border-gold/10">
                  <Image
                    src={post.cover_image}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>

                {/* Text content */}
                <div className="p-6 flex-grow flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <time className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider">{dateString}</time>
                    <h3 className="font-serif text-xl font-bold text-cream group-hover:text-gold transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-cream/65 line-clamp-3 font-light">
                      {post.excerpt}
                    </p>
                  </div>

                  <span className="text-xs uppercase tracking-widest text-gold font-bold inline-flex items-center space-x-1 hover:underline pt-2">
                    <span>Read Chronicle →</span>
                  </span>
                </div>
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
