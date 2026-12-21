import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Partner Guidelines — How Morsel Bite Works",
};

const RESTAURANT_STEPS = [
  {
    stepLabel: "Step 1 :",
    title: "Form Upload",
    description:
      "Through the Admin Dashboard, create a new listing easily. Simply complete the form by uploading a photo, menu name, price, number of servings (quantity), and permitted pickup hours.",
    imageSrc: "/images/guidelines/restaurant-step-1.png",
    imageAlt: "Ilustrasi mesin kasir dengan buah dan makanan surplus",
    imageSide: "left" as const,
  },
  {
    stepLabel: "Step 2 :",
    title: "Showcase Management",
    description:
      "Monitor all active listings. You have full control to edit details, remove listings, or change the availability status of each item at any time.",
    imageSrc: "/images/guidelines/restaurant-step-2.png",
    imageAlt: "Ilustrasi keranjang piknik berisi makanan segar",
    imageSide: "right" as const,
  },
  {
    stepLabel: "Step 3 :",
    title: "Incoming Order Process",
    description:
      "Get instant notifications every time a customer makes a reservation. Review incoming order details and quickly respond to Confirm or Decline the order.",
    imageSrc: "/images/guidelines/restaurant-step-3.png",
    imageAlt: "Ilustrasi monitor kasir menerima notifikasi pesanan masuk",
    imageSide: "left" as const,
  },
  {
    stepLabel: "Step 4 :",
    title: "Communication & Submit Orders",
    description:
      "Use the Chat feature if you need to coordinate with customers. When customers arrive, verify their orders, deliver the food, and complete the transaction in the system.",
    imageSrc: "/images/guidelines/restaurant-step-4.png",
    imageAlt: "Ilustrasi papan checklist hijau dengan tanda centang",
    imageSide: "right" as const,
  },
];

function ZigZagConnector({
  direction,
}: {
  direction: "left-to-right" | "right-to-left";
}) {
  return (
    <>
      <div
        aria-hidden="true"
        className="hidden md:block relative -my-6 lg:-my-8 w-full pointer-events-none select-none"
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
      <div
        aria-hidden="true"
        className="md:hidden mx-auto my-4 h-10 w-[2px] rounded-full bg-terracotta/65"
      />
    </>
  );
}

export default function MitraGuidelinesPage() {
  return (
    <div className="rounded-[28px] bg-white px-5 py-10 sm:px-10 sm:py-14 shadow-[0_6px_24px_rgba(0,0,0,0.04)] border border-neutral-100">
      <div className="flex flex-col items-center text-center">
        <p className="text-xs sm:text-sm font-medium text-ink">
          How Morsel Bite Works
        </p>
        <h1 className="mt-3 inline-flex items-center justify-center rounded-full border border-neutral-400/80 bg-white px-10 sm:px-14 py-2 font-heading text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-forest">
          For Restaurant
        </h1>
      </div>

      <div className="mt-10 sm:mt-14">
        {RESTAURANT_STEPS.map((step, idx) => {
          const isImageLeft = step.imageSide === "left";
          const isLast = idx === RESTAURANT_STEPS.length - 1;
          return (
            <div key={step.title}>
              <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-10 py-4 sm:py-6">
                <div
                  className={`flex justify-center md:col-span-5 ${
                    isImageLeft ? "md:order-1" : "md:order-2"
                  }`}
                >
                  <div className="w-56 sm:w-64 lg:w-[290px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={step.imageSrc}
                      alt={step.imageAlt}
                      loading={idx === 0 ? "eager" : "lazy"}
                      className="block h-auto w-full object-contain"
                    />
                  </div>
                </div>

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
                  <h2 className="mt-1 font-heading text-2xl sm:text-3xl lg:text-[34px] font-medium tracking-tight text-forest leading-tight">
                    {step.title}
                  </h2>
                  <p className="mx-auto md:mx-0 mt-3.5 max-w-md text-xs sm:text-sm leading-relaxed text-ink/85">
                    {step.description}
                  </p>
                </div>
              </div>

              {!isLast && (
                <ZigZagConnector
                  direction={isImageLeft ? "left-to-right" : "right-to-left"}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
