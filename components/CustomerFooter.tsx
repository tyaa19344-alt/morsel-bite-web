import Link from "next/link";
import { CreditCard, Headphones, Truck, UtensilsCrossed } from "lucide-react";
import { MorselLogo } from "./MorselLogo";

export function CustomerFooter() {
  return (
    <footer className="mt-auto bg-forest text-cream">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="space-y-3">
            <MorselLogo variant="terracotta" size="md" href="/" />
            <p className="text-sm font-medium text-cream/90">Morsel Bite</p>
            <p className="text-xs leading-relaxed text-cream/75 max-w-xs">
              Menyelamatkan makanan surplus berkualitas dari restoran lokal di
              Malang — hemat hingga 70%, kurangi food waste bersama.
            </p>
          </div>

          {/* Customer Information */}
          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-cream">
              Customer Information
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
              <li>
                <Link href="/guidelines" className="hover:text-cream transition">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:text-cream transition">
                  Browse Surplus Menu
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-cream transition">
                  Delivery &amp; Pickup Tracking
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-cream transition">
                  About Morsel Bite
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-cream">
              Information
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-cream/80">
              <li>Whatsapp: +62 878-7692-8748</li>
              <li>Email: ops@morselbite.id</li>
              <li>Malang, Jawa Timur</li>
            </ul>
            <div className="mt-5">
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-cream">
                Follow Us
              </p>
              <p className="mt-1 text-sm text-cream/80">@morselbite</p>
            </div>
          </div>

          {/* Sign up & Save */}
          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-cream">
              Sign Up and Save
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-cream/80">
              Subscribe to get special surplus offers, flash discounts, and news.
            </p>
            <div className="mt-4 space-y-2">
              <input
                type="email"
                placeholder="Enter your email..."
                className="w-full rounded-xl border border-cream/20 bg-forest-hover px-3.5 py-2.5 text-xs text-cream placeholder:text-cream/55 focus:border-terracotta focus:outline-none"
              />
              <button
                type="button"
                className="w-full rounded-xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-cream hover:bg-terracotta-hover transition cursor-pointer"
              >
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Bottom 4 trust highlights matching Figma */}
        <div className="mt-10 grid grid-cols-2 gap-4 border-t border-cream/15 pt-6 sm:grid-cols-4">
          <div className="flex items-center gap-2.5 text-xs text-cream/90">
            <Truck className="h-4 w-4 shrink-0 text-sage" />
            <span>Pickup &amp; Delivery</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-cream/90">
            <UtensilsCrossed className="h-4 w-4 shrink-0 text-sage" />
            <span>Delicious Surplus Food</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-cream/90">
            <CreditCard className="h-4 w-4 shrink-0 text-sage" />
            <span>QRIS, E-Wallet &amp; Cash</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-cream/90">
            <Headphones className="h-4 w-4 shrink-0 text-sage" />
            <span>Fast Response Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
