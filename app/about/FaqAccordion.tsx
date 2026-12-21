"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  ctaHref?: string;
  ctaLabel?: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "free",
    question: "Is Morsel Bite app free?",
    answer:
      "Yes! Signing up and browsing daily surplus meals on Morsel Bite is 100% free. You only pay for the discounted meals you reserve — saving up to 70% off regular menu prices while helping reduce food waste.",
    ctaHref: "/menu",
    ctaLabel: "Browse surplus menu",
  },
  {
    id: "business",
    question: "How to sign up my business?",
    answer:
      "Restaurants, bakeries, cafés, and local kitchens can register directly through our Mitra partner registration form. Upload your store info along with NIB and KTP documents, and once verified by our admin team, you can list surplus portions right away.",
    ctaHref: "/register?role=mitra",
    ctaLabel: "Register as a partner",
  },
  {
    id: "contact",
    question: "How to contact Morsel Bite?",
    answer:
      "You can reach our team via WhatsApp at +62 878-7692-8748 or email ops@morselbite.id. For order-specific help, you can also open a mediation ticket directly from your Order Tracking page.",
    ctaHref: "/orders",
    ctaLabel: "View order support",
  },
  {
    id: "cash",
    question: "Can i pay by cash?",
    answer:
      "Yes! Morsel Bite supports Cash on Pickup as well as digital payments including QRIS and E-Wallet (GoPay, OVO, DANA). Simply pick your preferred payment method at checkout.",
  },
];

export function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>(null);

  function toggleItem(id: string) {
    setOpenId((curr) => (curr === id ? null : id));
  }

  return (
    <div className="mt-8 border-t border-neutral-300">
      {FAQ_ITEMS.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="border-b border-neutral-300">
            <button
              type="button"
              onClick={() => toggleItem(item.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              className="flex w-full items-center justify-between gap-4 py-6 text-left transition hover:text-forest cursor-pointer"
            >
              <span className="font-heading text-base sm:text-lg font-medium text-ink">
                {item.question}
              </span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center text-forest transition-transform duration-200"
              >
                {isOpen ? (
                  <Minus className="h-5 w-5 stroke-[2.2]" />
                ) : (
                  <Plus className="h-5 w-5 stroke-[2.2]" />
                )}
              </span>
            </button>

            <div
              id={`faq-panel-${item.id}`}
              role="region"
              className={`grid transition-all duration-300 ease-in-out ${
                isOpen
                  ? "grid-rows-[1fr] opacity-100 pb-6"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">
                  {item.answer}
                </p>
                {item.ctaHref && item.ctaLabel && (
                  <Link
                    href={item.ctaHref}
                    className="mt-3 inline-flex items-center text-xs font-semibold text-forest underline decoration-forest/40 underline-offset-4 hover:text-terracotta hover:decoration-terracotta transition"
                  >
                    {item.ctaLabel} →
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
