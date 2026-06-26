import Link from "next/link";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-gold/10 bg-[#050B14] py-16 text-cream/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-6">
            <span className="font-serif text-2xl font-bold tracking-[0.25em] text-gold uppercase">
              Antigravity
            </span>
            <p className="max-w-md text-sm leading-relaxed text-cream/60">
              A meticulously curated sanctuary for those who seek the sublime. We combine rare, exquisite literature with rugged outdoor aesthetics, equipping your body and mind for the ultimate wilderness exploration.
            </p>
            <div className="italic text-gold/80 text-sm font-serif">
              "Rare literature for the wild at heart."
            </div>
          </div>

          {/* Nav Col */}
          <div className="space-y-4">
            <h4 className="font-serif text-gold font-semibold tracking-wider uppercase text-sm">
              The Collection
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/products" className="hover:text-gold transition-luxury">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/products?theme=Trail+Reading" className="hover:text-gold transition-luxury">
                  Trail Reading
                </Link>
              </li>
              <li>
                <Link href="/products?theme=Survival" className="hover:text-gold transition-luxury">
                  Survival Manuals
                </Link>
              </li>
              <li>
                <Link href="/products?theme=Deep+Woods" className="hover:text-gold transition-luxury">
                  Deep Woods Chronicles
                </Link>
              </li>
            </ul>
          </div>

          {/* Socials / Newsletter Col */}
          <div className="space-y-4">
            <h4 className="font-serif text-gold font-semibold tracking-wider uppercase text-sm">
              Chronicles
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/blog" className="hover:text-gold transition-luxury">
                  Our Narratives
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-gold transition-luxury">
                  Boutique Portal
                </Link>
              </li>
              <li>
                <a href="#" className="hover:text-gold transition-luxury">
                  Instagram
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gold transition-luxury">
                  Journal Archive
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="mt-12 pt-8 border-t border-gold/10 flex flex-col sm:flex-row items-center justify-between text-xs text-cream/45">
          <p>&copy; {currentYear} Antigravity. Crafted for the Elite Explorer.</p>
          <div className="flex space-x-6 mt-4 sm:mt-0">
            <a href="#" className="hover:text-gold transition-luxury">Privacy Policy</a>
            <a href="#" className="hover:text-gold transition-luxury">Terms of Service</a>
            <a href="#" className="hover:text-gold transition-luxury">Access Settings</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
