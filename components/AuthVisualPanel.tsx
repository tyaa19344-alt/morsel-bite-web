import { MorselLogo } from "./MorselLogo";

interface AuthVisualPanelProps {
  badge?: string;
  headline?: string;
  subcopy?: string;
}

export function AuthVisualPanel({
  badge = "Malang Surplus Food Rescue",
  headline = "Eat Well. Give More.",
  subcopy = "Selamatkan makanan surplus berkualitas dari restoran lokal dengan diskon hingga 70%.",
}: AuthVisualPanelProps) {
  return (
    <div className="relative hidden lg:flex flex-col items-center justify-between overflow-hidden bg-cream-elevated px-10 py-10 border-r border-cream-border">
      {/* Vertical sage-cream ribbon matching Figma Login/Signup visual panel */}
      <div
        className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-64 bg-[#EAF0D7]"
        aria-hidden="true"
      />

      {/* Top Logo */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <MorselLogo variant="terracotta" size="lg" href="/" />
        <span className="mt-3 inline-flex items-center rounded-full bg-forest/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-forest">
          {badge}
        </span>
      </div>

      {/* Overlapping 3 gourmet food bowls from Figma */}
      <div className="relative z-10 my-6 h-[390px] w-full max-w-[380px]">
        {/* Top-left salad bowl */}
        <div className="absolute left-2 top-0 h-44 w-44 drop-shadow-xl transition-transform duration-500 hover:scale-105">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/auth/bowl-salad.png"
            alt="Fresh surplus salad bowl"
            className="h-full w-full object-contain"
          />
        </div>

        {/* Center-right ramen bowl */}
        <div className="absolute right-0 top-16 h-60 w-60 drop-shadow-2xl transition-transform duration-500 hover:scale-105">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/auth/bowl-ramen.png"
            alt="Warm gourmet ramen bowl"
            className="h-full w-full object-contain"
          />
        </div>

        {/* Bottom-left salmon poke bowl */}
        <div className="absolute left-0 bottom-0 h-56 w-56 drop-shadow-2xl transition-transform duration-500 hover:scale-105">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/auth/bowl-poke.png"
            alt="Salmon poke surplus bowl"
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      {/* Bottom tagline */}
      <div className="relative z-10 max-w-sm rounded-2xl border border-cream-border bg-surface/90 backdrop-blur px-5 py-4 text-center shadow-sm">
        <p className="font-heading text-lg font-bold text-forest">{headline}</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{subcopy}</p>
      </div>
    </div>
  );
}
