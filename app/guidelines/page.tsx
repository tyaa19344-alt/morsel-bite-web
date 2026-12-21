import type { ReactNode } from "react";
import type { Metadata } from "next";
import { HomeNavbar } from "@/components/HomeNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";

export const metadata: Metadata = {
  title: "Guidelines — How Morsel Bite Works",
};

interface GuidelineStep {
  stepLabel: string;
  title: string;
  description: ReactNode;
  imageSrc: string;
  imageAlt: string;
  imageSide: "left" | "right";
  statusFlow?: boolean;
}

const CUSTOMER_STEPS: GuidelineStep[] = [
  {
    stepLabel: "Step 1 :",
    title: "Find Your Favorite Food",
    description:
      "Browse a wide selection of surplus food from nearby restaurants. Use the filters to search by category or location to suit your needs.",
    imageSrc: "/images/guidelines/customer-step-1.png",
    imageAlt: "Ilustrasi keranjang makanan hijau mencari menu favorit",
    imageSide: "left",
  },
  {
    stepLabel: "Step 2 :",
    title: "Booking & Confirmation",
    description: (
      <>
        Check out the menu details, photos, and prices. Before completing your
        order, choose the most convenient method:{" "}
        <strong className="font-semibold text-ink">Pickup or Delivery</strong>.
        Click{" "}
        <strong className="font-semibold text-ink">&ldquo;Reserve&rdquo;</strong>{" "}
        to secure your portion.
      </>
    ),
    imageSrc: "/images/guidelines/customer-step-2.png",
    imageAlt: "Ilustrasi pelanggan memesan makanan dengan topi merah",
    imageSide: "right",
  },
  {
    stepLabel: "Step 3 :",
    title: "Status Tracking",
    description:
      "Monitor your order's progress transparently. See status updates from Ordered, Prepared, to Ready for Pickup (for Pickup) or On-Delivery (for Delivery).",
    imageSrc: "/images/guidelines/customer-step-3.png",
    imageAlt: "Ilustrasi tas belanja hijau membawa makanan segar",
    imageSide: "left",
    statusFlow: true,
  },
  {
    stepLabel: "Step 4 :",
    title: "Take and Enjoy!",
    description:
      "If you choose Pickup, show proof of confirmation at the restaurant at the specified time. If you choose Delivery, simply relax and wait for your food to arrive at your location. Enjoy!",
    imageSrc: "/images/guidelines/customer-step-4.png",
    imageAlt: "Ilustrasi pelanggan senang memeluk kantong makanan surplus",
    imageSide: "right",
  },
];

const RESTAURANT_STEPS: GuidelineStep[] = [
  {
    stepLabel: "Step 1 :",
    title: "Form Upload",
    description:
      "Through the Admin Dashboard, create a new listing easily. Simply complete the form by uploading a photo, menu name, price, number of servings (quantity), and permitted pickup hours.",
    imageSrc: "/images/guidelines/restaurant-step-1.png",
    imageAlt: "Ilustrasi mesin kasir dengan nanas dan makanan di meja",
    imageSide: "left",
  },
  {
    stepLabel: "Step 2 :",
    title: "Showcase Management",
    description:
      "Monitor all active listings. You have full control to edit details, remove listings, or change the availability status of each item at any time.",
    imageSrc: "/images/guidelines/restaurant-step-2.png",
    imageAlt: "Ilustrasi keranjang piknik penuh buah, roti, dan hidangan",
    imageSide: "right",
  },
  {
    stepLabel: "Step 3 :",
    title: "Incoming Order Process",
    description:
      "Get instant notifications every time a customer makes a reservation. Review incoming order details and quickly respond to Confirm or Decline the order.",
    imageSrc: "/images/guidelines/restaurant-step-3.png",
    imageAlt: "Ilustrasi komputer kasir menerima notifikasi pesanan masuk",
    imageSide: "left",
  },
  {
    stepLabel: "Step 4 :",
    title: "Communication & Submit Orders",
    description:
      "Use the Chat feature if you need to coordinate with customers. When customers arrive, verify their orders, deliver the food, and complete the transaction in the system.",
    imageSrc: "/images/guidelines/restaurant-step-4.png",
    imageAlt: "Ilustrasi papan checklist hijau bertanda centang verifikasi",
    imageSide: "right",
  },
];

/**
 * Curved terracotta SVG connector matching the organic hand-drawn wave line
 * flowing between alternating left/right illustrations in Figma 729:1131.
 */
function ZigZagConnector({ direction }: { direction: "left-to-right" | "right-to-left" }) {
  return (
    <>
      {/* Desktop sweeping terracotta curve */}
      <div
        aria-hidden="true"
        className="hidden md:block relative -my-5 lg:-my-8 w-full pointer-events-none select-none"
      >
        <svg
          viewBox="0 0 1000 135"
          fill="none"
          className="mx-auto block h-24 lg:h-28 w-full max-w-[920px]"
          preserveAspectRatio="none"
        >
          {direction === "left-to-right" ? (
            <path
              d="M 215 4 C 212 96, 325 112, 495 66 C 665 20, 795 28, 792 130"
              stroke="#A86E4E"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M 792 4 C 795 96, 682 112, 510 66 C 340 20, 212 28, 215 130"
              stroke="#A86E4E"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}
        </svg>
      </div>

      {/* Mobile clean vertical terracotta connector */}
      <div
        aria-hidden="true"
        className="md:hidden mx-auto my-4 h-10 w-[2px] rounded-full bg-terracotta/65"
      />
    </>
  );
}

function SectionHeading({ pillTitle }: { pillTitle: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <p className="text-xs sm:text-sm font-medium text-ink">
        How Morsel Bite Works
      </p>
      <h2 className="mt-3 inline-flex items-center justify-center rounded-full border border-neutral-400/80 bg-white px-10 sm:px-14 py-2 font-heading text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-forest">
        {pillTitle}
      </h2>
    </div>
  );
}

function StepsTrack({ steps }: { steps: GuidelineStep[] }) {
  return (
    <div className="mt-10 sm:mt-14">
      {steps.map((step, idx) => {
        const isImageLeft = step.imageSide === "left";
        const isLast = idx === steps.length - 1;
        const connectorDirection: "left-to-right" | "right-to-left" =
          isImageLeft ? "left-to-right" : "right-to-left";

        return (
          <div key={step.title}>
            <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-10 py-4 sm:py-6">
              {/* Illustration Column */}
              <div
                className={`flex justify-center md:col-span-5 ${
                  isImageLeft ? "md:order-1" : "md:order-2"
                }`}
              >
                <div className="w-56 sm:w-64 lg:w-[295px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={step.imageSrc}
                    alt={step.imageAlt}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="block h-auto w-full object-contain"
                  />
                </div>
              </div>

              {/* Text Column */}
              <div
                className={`md:col-span-7 text-center md:text-left ${
                  isImageLeft
                    ? "md:order-2 md:pl-4 lg:pl-8"
                    : "md:order-1 md:pl-8 lg:pl-14"
                }`}
              >
                <p className="font-heading text-sm sm:text-base font-bold text-forest">
                  {step.stepLabel}
                </p>
                <h3 className="mt-1 font-heading text-2xl sm:text-3xl lg:text-[34px] font-medium tracking-tight text-forest leading-tight">
                  {step.title}
                </h3>

                {/* Mini Status Tracking Flow exclusively for Customer Step 3 */}
                {step.statusFlow && (
                  <div className="mt-3.5 flex flex-wrap items-center justify-center md:justify-start gap-1.5 text-xs sm:text-[13px] text-ink">
                    <span className="inline-flex items-center rounded-full border border-neutral-500 bg-white px-3 py-0.5 font-medium text-ink">
                      Ordered
                    </span>
                    <span className="text-ink-muted" aria-hidden="true">
                      →
                    </span>
                    <span className="font-medium">Prepared</span>
                    <span className="text-ink-muted" aria-hidden="true">
                      →
                    </span>
                    <span className="font-medium">Picked Up/On-Delivery</span>
                    <span className="text-ink-muted" aria-hidden="true">
                      →
                    </span>
                    <span className="font-medium">Arrived</span>
                  </div>
                )}

                <p className="mx-auto md:mx-0 mt-3.5 max-w-md text-xs sm:text-sm leading-relaxed text-ink/85">
                  {step.description}
                </p>
              </div>
            </div>

            {!isLast && <ZigZagConnector direction={connectorDirection} />}
          </div>
        );
      })}
    </div>
  );
}

export default function GuidelinesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      {/* Clean White Two-Tier Navbar matching Figma Guidelines */}
      <HomeNavbar />

      <main className="flex-1 bg-white">
        {/* 1. SECTION 1 — "For Customers" */}
        <section
          aria-labelledby="guidelines-customers"
          className="mx-auto max-w-5xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16 lg:px-8"
        >
          <div id="guidelines-customers">
            <SectionHeading pillTitle="For Customers" />
          </div>
          <StepsTrack steps={CUSTOMER_STEPS} />
        </section>

        {/* 2. BOLD FOREST GREEN HORIZONTAL SECTION DIVIDER */}
        <div className="mx-auto my-12 sm:my-16 max-w-5xl px-6 sm:px-8">
          <div className="h-[3px] w-full rounded-full bg-forest" />
        </div>

        {/* 3. SECTION 2 — "For Restaurant" */}
        <section
          aria-labelledby="guidelines-restaurant"
          className="mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10 lg:px-8"
        >
          <div id="guidelines-restaurant">
            <SectionHeading pillTitle="For Restaurant" />
          </div>
          <StepsTrack steps={RESTAURANT_STEPS} />
        </section>
      </main>

      <CustomerFooter />
    </div>
  );
}
