import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";

interface Post {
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
    content: `High ridges and empty spaces have always called to a certain breed of explorer. There is a silence at 8,000 feet that cannot be duplicated in the valleys below. It is not merely the absence of noise, but the presence of a vast, deliberate stillness.

Solo exploration is as much a psychological exercise as a physical one. When you leave the trailheads behind, you also leave the constant feedback loops of modern society. You are left alone with your thoughts, the crunch of your boots, and the rhythm of your breath. 

To prepare for such journeys, one must pack not just dry rations and lightweight bivouacs, but the right reading materials. Carrying a book like Thoreau's Walden or the works of John Muir provides a silent companion—an intellectual anchor to ground you when the shadows lengthen and the fire burns low.

In this meditation, we look at why the highlands draw us back, time and again, to seek the cold wind and the hard paths. It is in these moments of profound quiet that we reconnect with the wilderness, and ultimately, with ourselves.`,
    cover_image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1200",
    published_at: "2026-06-24T12:00:00Z"
  },
  {
    id: "post-2",
    title: "Essential Gear Care: Preserving Leather and Steel on the Trail",
    slug: "essential-gear-care",
    excerpt: "High-end tools require meticulous upkeep. Discover the artisanal techniques for oiling burls and protecting Damascus carbon steel blades from trail moisture.",
    content: `A fine tool is a lifelong investment. Whether it is a hand-forged Damascus carbon steel blade or a hand-bound leather logbook, the objects we carry into the wilderness tell our story. However, the elements are unforgiving. Rain, humidity, and grit will slowly degrade even the finest materials if left neglected.

For carbon steel blades, moisture is the primary enemy. Unlike cheap stainless steel, high-carbon Damascus will rust if not dried after use. Always wipe your blade clean, and apply a light coat of organic mineral oil or camellia oil before storing it in its sheath.

Leather sheaths and journal covers require similar care. Over time, leather loses its natural oils, leading to cracking and stiffness. Rubbing a high-grade beeswax conditioner or neatsfoot oil into the grain keeps the leather supple and highly water-resistant.

By caring for your equipment, you respect the craftsmanship that created it and guarantee that your gear will be ready for the next peak. The patina of time should speak of adventures successfully survived, not neglect.`,
    cover_image: "https://images.unsplash.com/photo-1478156671747-079694d21d5f?auto=format&fit=crop&q=80&w=1200",
    published_at: "2026-06-20T10:30:00Z"
  },
  {
    id: "post-3",
    title: "An Explorer's Library: Five Books to Carry Into the Wilderness",
    slug: "explorers-library",
    excerpt: "A guide to the finest literature to accompany your next backcountry camp. From classic transcendentalism to modern geographical narratives.",
    content: `What makes a book suitable for the wilderness? It must be compact enough to fit in a pocket, sturdy enough to survive damp nights, and deep enough to bear repeated readings by flashlight.

Here are five texts we recommend carrying on your next trek:

1. **Walden by Henry David Thoreau** – The quintessential manual of deliberate living.
2. **The Mountains of California by John Muir** – An ecstatic description of the Sierra Nevada.
3. **Desert Solitaire by Edward Abbey** – A fierce, poetic defense of the desert canyons.
4. **Leaves of Grass by Walt Whitman** – Poetry that breathes with the rhythm of the soil.
5. **The Outermost House by Henry Beston** – A year spent witnessing the seasons on Cape Cod.

Each of these books serves as a window into the natural world, expanding the landscape around you as you read. Pack them alongside your compass, and read them when the stars are high.`,
    cover_image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=1200",
    published_at: "2026-06-15T08:15:00Z"
  }
];

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getPost(slug: string): Promise<Post | null> {
  try {
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("slug", slug)
      .single();

    if (data) return data as Post;
  } catch (error) {
    console.error("Failed to query database for post", error);
  }

  // Fallback
  return FALLBACK_POSTS.find((p) => p.slug === slug) || null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const post = await getPost(resolvedParams.slug);

  if (!post) {
    return {
      title: "Post Not Found",
    };
  }

  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const resolvedParams = await params;
  const post = await getPost(resolvedParams.slug);

  if (!post) {
    notFound();
  }

  const dateString = new Date(post.published_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 flex-grow space-y-8 text-left">
      <div className="space-y-4">
        <Link
          href="/blog"
          className="text-xs uppercase tracking-widest text-cream/50 hover:text-gold transition-luxury inline-flex items-center space-x-1"
        >
          <span>← Back to Chronicles</span>
        </Link>
        <div className="space-y-2 pt-4">
          <time className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider">{dateString}</time>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-cream leading-tight">
            {post.title}
          </h1>
        </div>
      </div>

      {/* Cover Image */}
      <div className="relative aspect-[16/9] w-full bg-black/40 overflow-hidden border border-gold/15">
        <Image
          src={post.cover_image}
          alt={post.title}
          fill
          priority={true}
          sizes="(max-width: 1024px) 100vw, 800px"
          className="object-cover"
        />
      </div>

      {/* Narrative Body */}
      <article className="prose prose-invert max-w-none text-cream/80 text-sm sm:text-base leading-relaxed font-light whitespace-pre-line border-t border-gold/10 pt-8">
        {post.content}
      </article>
    </div>
  );
}
