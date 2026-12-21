import Link from "next/link";
import { Star } from "lucide-react";
import { HomeNavbar } from "@/components/HomeNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";

const TASTEBUDS_ITEMS = [
  {
    src: "/images/home/taste-1.png",
    alt: "Fresh sushi roll platter with chopsticks",
    query: "",
  },
  {
    src: "/images/home/taste-2.png",
    alt: "Party pizza box surplus deal",
    query: "Pizza",
  },
  {
    src: "/images/home/taste-3.png",
    alt: "Warm gourmet rice bowl",
    query: "Rice",
  },
  {
    src: "/images/home/taste-4.png",
    alt: "Crispy chicken katsu plate",
    query: "Katsu",
  },
  {
    src: "/images/home/taste-5.png",
    alt: "Indonesian nasi goreng on banana leaf",
    query: "Nasi",
  },
] as const;

const DID_YOU_KNOW_FACTS = [
  {
    text: "Indonesia wastes 48 million tons of food every year. Making it the 2nd largest food waste contributor in the world, worth Rp 551 trillion annually. — BAPPENAS 2021",
    bowlSrc: "/images/home/fact-bowl-1.png",
    bowlAlt: "Tempura udon ramen bowl",
    side: "right" as const,
  },
  {
    text: "Food waste is the 3rd largest emitter of greenhouse gases globally. If food waste were a country, it would be the third largest emitter of greenhouse gases after the US and China. — UN FAO",
    bowlSrc: "/images/home/fact-bowl-2.png",
    bowlAlt: "Cherry tomato spaghetti bowl",
    side: "left" as const,
  },
  {
    text: "1 in 3 people globally don't have access to adequate food. Yet one-third of all food produced worldwide is lost or wasted every year. — UN World Food Programme",
    bowlSrc: "/images/home/fact-bowl-3.png",
    bowlAlt: "Avocado and roasted vegetable grain bowl",
    side: "right" as const,
  },
] as const;

const IMPACT_STATS = [
  { value: "260+", label: "Businesses has joined us" },
  { value: "15K+", label: "People has saved others lives" },
  { value: "20 Tons", label: "Food saved from wasted" },
] as const;

const REVIEWS = [
  {
    photo: "/images/home/review-1.png",
    alt: "Pelanggan Morsel Bite menikmati makanan surplus bersama",
    stars: 4,
    quote:
      "Honestly didn't expect the food to be this good for the price. Picked up a bento box from a restaurant near me and it was still warm and fresh. Will definitely be coming back!",
    username: "@nadyaputrii",
  },
  {
    photo: "/images/home/review-2.png",
    alt: "Pelanggan Morsel Bite menikmati wrap makan siang",
    stars: 4,
    quote:
      "Such a great concept. I've been using Morsel Bite for 3 weeks now and I've saved so much money on lunch. The pickup process is super easy too, no hassle at all.",
    username: "@****nm12",
  },
  {
    photo: "/images/home/review-3.png",
    alt: "Pelanggan Morsel Bite menikmati burger surplus",
    stars: 4,
    quote:
      "Love that I'm helping reduce food waste while also getting a good deal. The app is straightforward and the restaurants near my area update their listings regularly",
    username: "@anonymus",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      {/* 1. CLEAN WHITE TWO-TIER NAVBAR (Exact Figma Home) */}
      <HomeNavbar />

      <main className="flex-1 bg-white">
        {/* 2. HERO SECTION ("Eat Well. Give More.") + CURVED WAVE */}
        <section className="relative w-full overflow-hidden bg-white">
          {/* Pastel Hero Stage with Floating Food Visuals (Full-Bleed Edge-to-Edge) */}
          <div className="relative w-full bg-[#F0F1C5]">
            <div className="relative w-full min-h-[470px] sm:min-h-0 sm:aspect-[1440/1058] max-h-[960px] overflow-hidden">
              {/* Background Floating Foods & Organic White Wave Base */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/home/hero-bg.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-bottom opacity-60 sm:opacity-100"
              />

              {/* Centered Staggered Forest Green Headline + Dual White Pill CTAs */}
              <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col items-center justify-center px-5 pt-12 pb-20 sm:px-8 sm:pt-8 sm:pb-28 md:pb-36">
                <h1 className="w-full max-w-[920px] font-heading font-extrabold tracking-tight text-forest leading-[1.06]">
                  <span className="block text-left pl-2 sm:pl-14 md:pl-20 text-[44px] sm:text-6xl md:text-7xl lg:text-[86px]">
                    Eat Well.
                  </span>
                  <span className="block text-right pr-2 sm:pr-6 md:pr-12 text-[44px] sm:text-6xl md:text-7xl lg:text-[86px]">
                    Give More.
                  </span>
                </h1>

                <div className="mt-8 sm:mt-11 md:mt-14 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-8">
                  <Link
                    href="/menu"
                    className="inline-flex h-11 sm:h-12 min-w-[205px] sm:min-w-[225px] items-center justify-center rounded-full border border-forest/55 bg-white px-7 text-sm font-semibold text-ink shadow-xs transition hover:border-forest hover:bg-forest hover:text-cream"
                  >
                    Find food nearby
                  </Link>
                  <span
                    aria-hidden="true"
                    className="hidden sm:block h-11 w-px bg-forest/35"
                  />
                  <Link
                    href="/register?role=mitra"
                    className="inline-flex h-11 sm:h-12 min-w-[205px] sm:min-w-[225px] items-center justify-center rounded-full border border-forest/55 bg-white px-7 text-sm font-semibold text-ink shadow-xs transition hover:border-forest hover:bg-forest hover:text-cream"
                  >
                    Sign up business
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Curved Repeating Wave Text on Pure White Below Hero Wave */}
          <div className="relative z-10 -mt-2 sm:-mt-4 w-full overflow-hidden bg-white">
            <svg
              viewBox="0 0 1440 120"
              className="relative left-1/2 block h-auto w-[180%] -translate-x-1/2 sm:left-0 sm:w-full sm:translate-x-0"
              role="img"
              aria-label="Save food. Save money. Save Planet."
            >
              <defs>
                <path
                  id="morsel-wave-ribbon"
                  d="M-60,54 C115,104 225,10 400,60 C575,110 685,12 860,62 C1035,112 1145,14 1320,62 C1415,88 1475,46 1560,54"
                />
              </defs>
              <text
                className="fill-forest font-heading font-extrabold"
                fontSize="29"
                letterSpacing="0.3"
              >
                <textPath href="#morsel-wave-ribbon" startOffset="-2%">
                  Save food. Save money. Save Planet. Save food. Save money. Save
                  Planet. Save food. Save money. Save Planet.
                </textPath>
              </text>
            </svg>
          </div>
        </section>

        {/* Subtle Editorial Divider */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6">
          <hr className="border-neutral-200" />
        </div>

        {/* 3. SECTION "Amaze your tastebuds" */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h2 className="text-center font-heading text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-forest">
            Amaze your tastebuds
          </h2>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
            {TASTEBUDS_ITEMS.map((item) => (
              <Link
                key={item.src}
                href={
                  item.query
                    ? `/menu?q=${encodeURIComponent(item.query)}`
                    : "/menu"
                }
                className="group block overflow-hidden bg-neutral-100 shadow-xs transition hover:shadow-md"
              >
                <div className="aspect-[245/334] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-9 flex justify-center">
            <Link
              href="/menu"
              className="inline-flex h-11 items-center justify-center rounded-full border border-ink/75 bg-white px-8 text-sm font-medium text-ink transition hover:border-forest hover:bg-forest hover:text-cream"
            >
              Browse food
            </Link>
          </div>
        </section>

        {/* 4. SECTION "Did you know?" & IMPACT STATS */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h2 className="text-center font-heading italic text-3xl sm:text-4xl font-bold text-forest">
            Did you know?
          </h2>

          {/* 3 Rounded Sage Green Fact Banners with Alternating Overlapping Round Bowls */}
          <div className="mt-14 sm:mt-16 space-y-16 sm:space-y-20">
            {DID_YOU_KNOW_FACTS.map((fact) => {
              const isRight = fact.side === "right";
              return (
                <div
                  key={fact.bowlSrc}
                  className="relative mx-auto max-w-[920px]"
                >
                  <div
                    className={`relative flex flex-col items-center gap-5 rounded-[22px] bg-[#A5B68D] px-6 py-7 text-white shadow-xs md:min-h-[132px] md:flex-row md:py-6 ${
                      isRight
                        ? "md:pl-12 md:pr-52 text-center md:text-left"
                        : "md:pl-52 md:pr-12 text-center md:text-right"
                    }`}
                  >
                    {/* Mobile Bowl (cleanly centered inside/above card on small screens) */}
                    <div className="h-36 w-36 shrink-0 md:hidden drop-shadow-md">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={fact.bowlSrc}
                        alt={fact.bowlAlt}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <p className="text-sm sm:text-[15px] leading-relaxed font-normal text-white">
                      {fact.text}
                    </p>
                  </div>

                  {/* Desktop Overlapping Round Food Bowl (Right / Left / Right) */}
                  <div
                    className={`pointer-events-none hidden md:block absolute top-1/2 -translate-y-1/2 h-52 w-52 lg:h-60 lg:w-60 drop-shadow-lg ${
                      isRight ? "-right-10 lg:-right-16" : "-left-10 lg:-left-16"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fact.bowlSrc}
                      alt={fact.bowlAlt}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Terracotta Mission Callout */}
          <div className="mx-auto mt-20 max-w-2xl text-center">
            <p className="font-heading text-xl sm:text-2xl font-semibold leading-snug text-terracotta">
              While millions go hungry, tons of food are thrown away every day.
              It&apos;s time to break the cycle.
            </p>
            <p className="mx-auto mt-4 max-w-lg text-xs sm:text-sm leading-relaxed text-ink/80">
              At Morsel Bite, every reservation you make is a direct act against
              food waste. Small actions, collective impact.
            </p>
          </div>

          {/* 3 Large Sage Green Impact Stats */}
          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3 text-center">
            {IMPACT_STATS.map((stat) => (
              <div key={stat.value} className="flex flex-col items-center">
                <span className="font-heading text-5xl sm:text-6xl lg:text-[68px] font-bold tracking-tight text-[#A5B68D] leading-none">
                  {stat.value}
                </span>
                <span className="mt-2.5 text-xs sm:text-sm font-medium text-ink/75">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom Divider Line matching Figma */}
          <hr className="mt-16 border-neutral-200" />
        </section>

        {/* 5. SECTION "Rating and reviews" */}
        <section className="relative overflow-hidden bg-white px-4 pt-8 pb-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              <h2 className="font-heading italic text-3xl sm:text-4xl font-bold text-forest">
                Rating and reviews
              </h2>
              <div className="mx-auto mt-4 h-px w-64 sm:w-96 bg-neutral-300" />
            </div>

            <div className="relative mx-auto mt-14 max-w-5xl">
              {/* Playful Left Dumpling Accent (Desktop Only, blends seamlessly on white) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/home/decor-dumpling.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none select-none hidden xl:block absolute -left-36 bottom-6 w-36 object-contain"
              />

              {/* Playful Right Salmon Nigiri Accent (Desktop Only, blends seamlessly on white) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/home/decor-sushi.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none select-none hidden xl:block absolute -right-32 top-16 w-32 object-contain"
              />

              {/* 3 Vertical Thin-Bordered Review Cards */}
              <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
                {REVIEWS.map((review) => (
                  <article
                    key={review.username}
                    className="flex flex-col border border-neutral-400 bg-white transition hover:shadow-md"
                  >
                    <div className="aspect-[312/274] w-full overflow-hidden border-b border-neutral-300 bg-neutral-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={review.photo}
                        alt={review.alt}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      {/* Star Rating Row */}
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`${review.stars} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < review.stars
                                ? "fill-[#E5A33A] text-[#E5A33A]"
                                : "fill-neutral-200 text-neutral-300"
                            }`}
                          />
                        ))}
                      </div>

                      {/* Testimonial Text */}
                      <p className="mt-3.5 flex-1 text-center text-xs leading-relaxed text-ink/90">
                        {review.quote}
                      </p>

                      {/* Bottom Row: Username + Closing Double Quote Mark */}
                      <div className="mt-5 flex items-end justify-between">
                        <span className="text-[11px] font-medium text-neutral-400">
                          {review.username}
                        </span>
                        <svg
                          viewBox="0 0 32 24"
                          className="h-6 w-7 fill-ink shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M13.5 0H2v11.5h6.3c-.2 3.8-2.2 6.6-6 8.3l2.2 4.2C10.9 21.1 13.5 16.4 13.5 9.8V0zm18 0H20v11.5h6.3c-.2 3.8-2.2 6.6-6 8.3l2.2 4.2C28.9 21.1 31.5 16.4 31.5 9.8V0z" />
                        </svg>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <CustomerFooter />
    </div>
  );
}
