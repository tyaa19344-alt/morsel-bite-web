import type { Metadata } from "next";
import { HomeNavbar } from "@/components/HomeNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { FaqAccordion } from "./FaqAccordion";

export const metadata: Metadata = {
  title: "About Us",
};

const HERO_PHOTOS = [
  {
    src: "/images/about/hero-1.png",
    alt: "Nelayan lokal menangkap ikan di atas perahu",
  },
  {
    src: "/images/about/hero-2.png",
    alt: "Petani memanen hasil ladang di sawah",
  },
  {
    src: "/images/about/hero-3.png",
    alt: "Petani memikul keranjang hasil panen di perbukitan",
  },
] as const;

const IMPACT_METRICS = [
  { value: "1.2M+", label: "MEALS RESCUED" },
  { value: "2.8K Tons", label: "CO2 SAVED" },
  { value: "260+", label: "RESTAURANTS" },
] as const;

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      {/* Clean White Two-Tier Navbar matching Figma About Us */}
      <HomeNavbar />

      <main className="flex-1 bg-white">
        {/* 1. HEADER "ABOUT US" */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16 lg:px-8">
          <div className="flex items-center gap-5 sm:gap-10">
            <span aria-hidden="true" className="h-px flex-1 bg-neutral-400" />
            <h1 className="shrink-0 font-heading text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-wide text-forest uppercase">
              ABOUT US
            </h1>
            <span aria-hidden="true" className="h-px flex-1 bg-neutral-400" />
          </div>

          <p className="mx-auto mt-6 max-w-2xl text-center text-xs sm:text-sm leading-relaxed text-terracotta">
            Morsel Bite is a food surplus rescue platform connecting restaurants
            with leftover meals to customers who want fresh, affordable food
            before it goes to waste.
          </p>
        </section>

        {/* 2. HERO 3 VERTICAL PHOTOS (NO GAP) + IMPACT STATS */}
        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
          <div className="grid grid-cols-1 gap-0 overflow-hidden sm:grid-cols-3">
            {HERO_PHOTOS.map((photo) => (
              <div
                key={photo.src}
                className="aspect-[390/548] w-full overflow-hidden bg-neutral-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="block h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          <div className="mt-10 sm:mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3 text-center">
            {IMPACT_METRICS.map((metric) => (
              <div key={metric.label} className="flex flex-col items-center">
                <span className="font-heading text-4xl sm:text-5xl font-bold tracking-tight text-[#A5B68D] leading-none">
                  {metric.value}
                </span>
                <span className="mt-2.5 font-heading text-xs sm:text-[13px] font-bold tracking-wider text-terracotta uppercase">
                  {metric.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 3. QUOTE SECTION (2 COLUMNS) */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-14">
            <div className="relative md:col-span-6 px-4 sm:px-8 py-6">
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute -top-4 left-0 font-serif text-6xl sm:text-7xl font-bold leading-none text-forest"
              >
                &ldquo;
              </span>
              <blockquote className="font-serif text-xl sm:text-2xl lg:text-[26px] font-bold leading-snug text-forest">
                Somebody worked really hard for that food. A farmer, a cook, a
                restaurant owner. The least we can do is make sure it
                doesn&apos;t end up in the trash.
              </blockquote>
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute -bottom-8 right-2 font-serif text-6xl sm:text-7xl font-bold leading-none text-forest"
              >
                &rdquo;
              </span>
            </div>

            <div className="md:col-span-6">
              <div className="aspect-[545/306] w-full overflow-hidden bg-neutral-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about/food-waste.png"
                  alt="Buah dan sayuran sisa yang seharusnya bisa diselamatkan"
                  loading="lazy"
                  className="block h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. FARMER STORY SECTION (OVERLAPPING PHOTOS + VERTICAL DIVIDER) */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-12">
            {/* Left: Overlapping Farmer Hands + Rice Terrace Collage */}
            <div className="md:col-span-5 flex justify-center md:justify-start">
              <div className="w-full max-w-[440px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about/farmer-story.png"
                  alt="Tangan petani pekerja keras dan hamparan terasering sawah"
                  loading="lazy"
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>

            {/* Right: Thin Left Vertical Divider + Sage Heading + Story Copy */}
            <div className="md:col-span-7 md:border-l md:border-neutral-400 md:pl-8 lg:pl-12 md:py-8">
              <h2 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-bold leading-tight text-[#A5B68D]">
                Behind every meal is a farmer&apos;s hard work.
              </h2>
              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-forest/90">
                Food is not just food, it&apos;s labor, love, and life. Every
                meal rescued on Morsel Bite honors the hands that grew it and
                the communities that depend on it.
              </p>
            </div>
          </div>
        </section>

        {/* 5. LEARN ABOUT OUR BUSINESS MODEL */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-14">
            <div className="md:col-span-6">
              <p className="font-heading text-xl sm:text-2xl font-bold tracking-wide text-[#A5B68D] uppercase">
                LEARN ABOUT
              </p>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold tracking-wide text-terracotta uppercase">
                OUR BUSINESS MODEL
              </h2>

              <div className="mt-5 space-y-4 text-sm sm:text-[15px] leading-relaxed text-ink/85">
                <p>
                  Morsel Bite connects restaurants with surplus food to
                  customers who want quality meals at honest prices — reducing
                  waste at every step.
                </p>
                <p>
                  By listing unsold meals at up to 70% off, restaurants recover
                  revenue they would have lost, and customers get access to food
                  that deserves to be eaten. In Indonesia alone, 48 million tons
                  of food goes to waste every year. We&apos;re here to change
                  that number.
                </p>
              </div>
            </div>

            <div className="md:col-span-6">
              <div className="aspect-[571/410] w-full overflow-hidden bg-neutral-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about/delivery-courier.png"
                  alt="Kurir Morsel Bite membawa kantong kertas makanan surplus"
                  loading="lazy"
                  className="block h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6. GROWING ACROSS INDONESIA */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-12">
            {/* Left: Forest Green Southeast Asia–Australia Globe */}
            <div className="md:col-span-5 flex justify-center md:justify-start">
              <div className="w-64 sm:w-80 lg:w-[360px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about/indonesia-globe.png"
                  alt="Ilustrasi peta Asia Tenggara, Indonesia, dan Australia"
                  loading="lazy"
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>

            {/* Right: Right-Aligned Copy matching Figma */}
            <div className="md:col-span-7 text-left md:text-right">
              <p className="font-heading text-lg sm:text-xl lg:text-2xl font-bold tracking-wide text-[#A5B68D] uppercase">
                IS MORSEL BITE AVAILABLE IN MY AREA?
              </p>
              <h2 className="mt-1.5 font-heading text-2xl sm:text-3xl font-extrabold tracking-wide text-terracotta uppercase">
                GROWING ACROSS INDONESIA
              </h2>
              <p className="mt-5 md:ml-auto max-w-xl text-sm sm:text-[15px] leading-relaxed text-ink/85">
                We started in Malang because that&apos;s where the idea was
                born. Today, Morsel Bite is expanding to more cities across
                Indonesia, bringing surplus food rescue closer to more
                restaurants and more people who deserve a good meal at a fair
                price.
              </p>
            </div>
          </div>
        </section>

        {/* 7. FAQS — HOW TO USE MORSEL BITE */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16 lg:px-8">
          <p className="font-heading text-3xl sm:text-4xl font-extrabold tracking-wide text-[#A5B68D] uppercase">
            FAQS
          </p>
          <h2 className="mt-1 font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wide text-terracotta uppercase">
            HOW TO USE MORSEL BITE
          </h2>

          <FaqAccordion />
        </section>
      </main>

      <CustomerFooter />
    </div>
  );
}
