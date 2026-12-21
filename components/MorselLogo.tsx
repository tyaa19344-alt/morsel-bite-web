import Link from "next/link";

interface MorselLogoProps {
  variant?: "terracotta" | "forest" | "cream";
  size?: "sm" | "md" | "lg";
  href?: string;
  subtitle?: string;
}

const SIZE_CLASSES = {
  sm: {
    text: "text-xl tracking-tight",
    leafWrap: "w-[17px] h-[22px] mx-[1px] -mb-[2px]",
    sprigWrap: "w-[9px] h-[11px] left-[4.5px] top-[6.5px]",
  },
  md: {
    text: "text-[28px] tracking-tight",
    leafWrap: "w-[23px] h-[30px] mx-[1.5px] -mb-[3px]",
    sprigWrap: "w-[12px] h-[15px] left-[6px] top-[9px]",
  },
  lg: {
    text: "text-[38px] tracking-tight",
    leafWrap: "w-[31px] h-[40px] mx-[2px] -mb-[4px]",
    sprigWrap: "w-[16px] h-[20px] left-[8px] top-[12px]",
  },
};

const COLOR_CLASSES = {
  terracotta: "text-terracotta",
  forest: "text-forest",
  cream: "text-cream",
};

export function MorselLogo({
  variant = "terracotta",
  size = "md",
  href = "/",
  subtitle,
}: MorselLogoProps) {
  const s = SIZE_CLASSES[size];
  const color = COLOR_CLASSES[variant];

  const content = (
    <span className="inline-flex flex-col items-start select-none">
      <span
        className={`inline-flex items-baseline font-sans font-normal leading-none ${s.text} ${color}`}
      >
        <span>m</span>
        <span
          className={`relative inline-block shrink-0 ${s.leafWrap}`}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/brand/logo-leaf-outline.svg"
            alt=""
            width={80}
            height={133}
            className="absolute inset-0 h-full w-full -rotate-[18deg] object-contain"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/brand/logo-leaf-sprig.svg"
            alt=""
            width={44}
            height={54}
            className={`absolute object-contain ${s.sprigWrap}`}
          />
        </span>
        <span>rsel</span>
        <span className="ml-1.5">bite</span>
      </span>
      {subtitle && (
        <span className="mt-0.5 text-[11px] font-medium tracking-wide text-ink-muted">
          {subtitle}
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="Morsel Bite Home"
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 rounded-md"
    >
      {content}
    </Link>
  );
}
