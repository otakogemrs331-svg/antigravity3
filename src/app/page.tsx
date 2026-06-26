import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1">
      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center py-32 px-4 text-center bg-radial from-[#0B132B]/80 via-[#050B14] to-[#050B14] border-b border-gold/10 overflow-hidden">
        {/* Subtle decorative gold shapes */}
        <div className="absolute top-1/4 left-10 w-96 h-96 bg-gold/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-forest-light/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto space-y-8 z-10">
          <div className="inline-flex items-center space-x-2 border border-gold/30 rounded-full px-4 py-1.5 bg-[#0B132B] text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            <span>The Collection is Live</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-cream">
            Equipping both the <br />
            <span className="font-serif italic text-gold">Mind and the Journey</span>
          </h1>

          <p className="max-w-xl mx-auto text-base sm:text-lg text-cream/70 leading-relaxed font-light">
            Antigravity is a curated sanctuary combining premium outdoor equipment with exquisite, rare literature. Built for those who walk the high trails and ponder the deep spaces.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/products"
              className="w-full sm:w-auto px-8 py-4 bg-gold hover:bg-gold-hover text-[#050B14] font-semibold text-sm uppercase tracking-widest transition-luxury shadow-lg shadow-gold/10 hover:shadow-gold/20"
            >
              Explore Collection
            </Link>
            <Link
              href="/blog"
              className="w-full sm:w-auto px-8 py-4 border border-gold/30 hover:border-gold hover:bg-[#0B132B] text-cream font-semibold text-sm uppercase tracking-widest transition-luxury"
            >
              Read the Chronicles
            </Link>
          </div>
        </div>
      </section>

      {/* Grid Collections */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-cream uppercase">
            Curated Themes
          </h2>
          <p className="max-w-lg mx-auto text-sm text-cream/65">
            Meticulously matched literature and gear designed to suit specific environments.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Theme 1 */}
          <div className="border border-gold/10 hover:border-gold/35 bg-[#050B14] p-8 flex flex-col justify-between group transition-luxury relative overflow-hidden">
            <div className="space-y-4">
              <span className="font-serif italic text-gold text-2xl">01</span>
              <h3 className="text-xl font-bold tracking-wide uppercase text-cream">
                Trail Reading
              </h3>
              <p className="text-sm text-cream/60 leading-relaxed">
                Lightweight, beautifully bound paperbacks and custom reading straps designed to fit perfectly into your rucksack. Made for long afternoons at the peak.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-gold/10 flex items-center justify-between text-xs uppercase tracking-widest text-gold font-semibold group-hover:translate-x-1 transition-transform">
              <Link href="/products?theme=Trail+Reading" className="hover:underline">Explore Trail →</Link>
            </div>
          </div>

          {/* Theme 2 */}
          <div className="border border-gold/10 hover:border-gold/35 bg-[#050B14] p-8 flex flex-col justify-between group transition-luxury relative overflow-hidden">
            <div className="space-y-4">
              <span className="font-serif italic text-gold text-2xl">02</span>
              <h3 className="text-xl font-bold tracking-wide uppercase text-cream">
                Survival Chronicles
              </h3>
              <p className="text-sm text-cream/60 leading-relaxed">
                Essential guides to weather patterns, botany, and topography, paired with premium pocket knives and emergency signaling devices.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-gold/10 flex items-center justify-between text-xs uppercase tracking-widest text-gold font-semibold group-hover:translate-x-1 transition-transform">
              <Link href="/products?theme=Survival" className="hover:underline">Explore Survival →</Link>
            </div>
          </div>

          {/* Theme 3 */}
          <div className="border border-gold/10 hover:border-gold/35 bg-[#050B14] p-8 flex flex-col justify-between group transition-luxury relative overflow-hidden">
            <div className="space-y-4">
              <span className="font-serif italic text-gold text-2xl">03</span>
              <h3 className="text-xl font-bold tracking-wide uppercase text-cream">
                Deep Woods Philosophy
              </h3>
              <p className="text-sm text-cream/60 leading-relaxed">
                Hardcover philosophical explorations, wilderness memoirs, and brass bookmarks that develop a beautiful patina during quiet nights under the stars.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-gold/10 flex items-center justify-between text-xs uppercase tracking-widest text-gold font-semibold group-hover:translate-x-1 transition-transform">
              <Link href="/products?theme=Deep+Woods" className="hover:underline">Explore Woods →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Statement */}
      <section className="bg-[#0B132B] border-y border-gold/10 py-24 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-6">
          <svg
            className="w-10 h-10 text-gold mx-auto opacity-70"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M13 14.725c0-5.141 3.892-10.519 10-11.725l.944 2c-4.434 1.062-6.944 4.51-6.944 8h5v7h-9v-5.275zm-13 0c0-5.141 3.892-10.519 10-11.725l.944 2c-4.434 1.062-6.944 4.51-6.944 8h5v7h-9v-5.275z" />
          </svg>
          <blockquote className="font-serif text-xl sm:text-2xl text-cream italic leading-relaxed">
            "I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived."
          </blockquote>
          <cite className="block text-xs uppercase tracking-[0.2em] text-gold font-semibold not-italic">
            — Henry David Thoreau, Walden
          </cite>
        </div>
      </section>
    </div>
  );
}
