"use client";

import { useState } from "react";
import {
  Banknote,
  Bell,
  CheckCircle2,
  ShieldCheck,
  UserCog,
} from "lucide-react";

interface SettingsState {
  platformName: string;
  commissionFee: string;
  customerServiceFee: string;
  minSurplusDiscount: string;
  requireNibKtp: boolean;
  manualFoodApproval: boolean;
  autoNotifyDisputes: boolean;
  autoExpireListings: boolean;
  emailDigest: boolean;
}

const DEFAULT_SETTINGS: SettingsState = {
  platformName: "Morsel Bite",
  commissionFee: "10%",
  customerServiceFee: "Rp 2.000",
  minSurplusDiscount: "20%",
  requireNibKtp: true,
  manualFoodApproval: true,
  autoNotifyDisputes: true,
  autoExpireListings: true,
  emailDigest: true,
};

function GreenSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
        checked ? "bg-[#2C6B3F]" : "bg-neutral-300"
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition ${
          checked ? "translate-x-5.5" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<
    "general" | "verification" | "roles" | "notifications"
  >("general");
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] =
    useState<SettingsState>(DEFAULT_SETTINGS);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function handleSave() {
    setSavedSnapshot(settings);
    setSavedMsg("Pengaturan Admin Portal berhasil disimpan.");
    setTimeout(() => setSavedMsg(null), 3500);
  }

  function handleCancel() {
    setSettings(savedSnapshot);
    setSavedMsg(null);
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col justify-between gap-6">
      <div className="space-y-6">
        {/* 4 Underline Navigation Tabs matching Figma Admin Settings */}
        <div className="flex flex-wrap items-center gap-6 border-b border-[#E5EAE4]">
          {(
            [
              { key: "general", label: "General & Platform Fees" },
              { key: "verification", label: "Verification Rules" },
              { key: "roles", label: "Admin Roles & Access" },
              { key: "notifications", label: "Notifications" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`border-b-2 pb-3 text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === t.key
                  ? "border-[#2C6B3F] text-[#1E5631]"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-[#2C6B3F] px-4 py-3 text-xs font-semibold text-white">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        {/* TAB 1: General & Platform Fees (Exact 2-Card Figma Layout) */}
        {activeTab === "general" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
            {/* Left Card: Platform & Commission Settings */}
            <section className="rounded-2xl border border-[#DCE3DB] bg-white p-6">
              <div className="flex items-center gap-2.5">
                <Banknote className="h-5 w-5 text-[#2C6B3F]" />
                <h2 className="font-heading text-base font-bold text-ink">
                  Platform &amp; Commission Settings
                </h2>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Configure core marketplace branding, transaction fees, and
                surplus pricing thresholds.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Platform Name
                  </label>
                  <input
                    type="text"
                    value={settings.platformName}
                    onChange={(e) =>
                      setSettings({ ...settings, platformName: e.target.value })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD4] bg-white px-3.5 text-sm text-ink focus:border-[#2C6B3F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Platform Commission Fee (%)
                  </label>
                  <input
                    type="text"
                    value={settings.commissionFee}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        commissionFee: e.target.value,
                      })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD4] bg-white px-3.5 text-sm text-ink focus:border-[#2C6B3F] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Applied to each completed surplus food rescue order.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Customer Service Fee (Rp)
                  </label>
                  <input
                    type="text"
                    value={settings.customerServiceFee}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        customerServiceFee: e.target.value,
                      })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD4] bg-white px-3.5 text-sm text-ink focus:border-[#2C6B3F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Minimum Surplus Discount (%)
                  </label>
                  <input
                    type="text"
                    value={settings.minSurplusDiscount}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        minSurplusDiscount: e.target.value,
                      })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD4] bg-white px-3.5 text-sm text-ink focus:border-[#2C6B3F] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Minimum markdown required for partner listings to qualify as
                    surplus rescue.
                  </p>
                </div>
              </div>
            </section>

            {/* Right Card: Verification & Mediation Policies */}
            <section className="rounded-2xl border border-[#DCE3DB] bg-white p-6">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#2C6B3F]" />
                <h2 className="font-heading text-base font-bold text-ink">
                  Verification &amp; Mediation Policies
                </h2>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Manage compliance gates for partner onboarding, food safety
                reviews, and dispute SLAs.
              </p>

              <div className="mt-5 divide-y divide-[#EEF2EE]">
                <div className="flex items-start justify-between gap-4 py-4 first:pt-1">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-ink">
                      Require NIB/KTP for Restaurant Registration
                    </p>
                    <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                      Partners must upload valid business registration or
                      national ID before listing surplus meals.
                    </p>
                  </div>
                  <GreenSwitch
                    checked={settings.requireNibKtp}
                    label="Require NIB/KTP for Restaurant Registration"
                    onChange={() =>
                      setSettings({
                        ...settings,
                        requireNibKtp: !settings.requireNibKtp,
                      })
                    }
                  />
                </div>

                <div className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-ink">
                      Manual Admin Approval for New Food Listings
                    </p>
                    <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                      Hold newly submitted surplus bundles in the verification
                      queue until reviewed by operations.
                    </p>
                  </div>
                  <GreenSwitch
                    checked={settings.manualFoodApproval}
                    label="Manual Admin Approval for New Food Listings"
                    onChange={() =>
                      setSettings({
                        ...settings,
                        manualFoodApproval: !settings.manualFoodApproval,
                      })
                    }
                  />
                </div>

                <div className="flex items-start justify-between gap-4 py-4 last:pb-1">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-ink">
                      Auto-notify Admin on Unresolved Disputes (&gt; 30 mins)
                    </p>
                    <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                      Escalate open customer-partner mediation tickets to
                      on-duty coordinators after 30 minutes.
                    </p>
                  </div>
                  <GreenSwitch
                    checked={settings.autoNotifyDisputes}
                    label="Auto-notify Admin on Unresolved Disputes"
                    onChange={() =>
                      setSettings({
                        ...settings,
                        autoNotifyDisputes: !settings.autoNotifyDisputes,
                      })
                    }
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === "verification" && (
          <section className="max-w-2xl rounded-2xl border border-[#DCE3DB] bg-white p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <ShieldCheck className="h-5 w-5 text-[#2C6B3F]" />
              Automated Quality &amp; Freshness Checks
            </h2>
            <div className="flex items-start justify-between gap-4 border-t border-[#EEF2EE] pt-4">
              <div>
                <p className="text-sm font-bold text-ink">
                  Auto-expire unsold surplus after pickup window closes
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Automatically hide listings once the restaurant pickup end
                  time passes.
                </p>
              </div>
              <GreenSwitch
                checked={settings.autoExpireListings}
                label="Auto-expire listings"
                onChange={() =>
                  setSettings({
                    ...settings,
                    autoExpireListings: !settings.autoExpireListings,
                  })
                }
              />
            </div>
          </section>
        )}

        {activeTab === "roles" && (
          <section className="max-w-2xl rounded-2xl border border-[#DCE3DB] bg-white p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <UserCog className="h-5 w-5 text-[#2C6B3F]" />
              Authorized Admin Operators
            </h2>
            <div className="flex items-center justify-between rounded-xl border border-[#E5EAE4] p-4 text-xs">
              <div>
                <p className="font-bold text-ink">Admin Morsel Bite</p>
                <p className="text-ink-muted">ops@morselbite.id · @admin_mb</p>
              </div>
              <span className="rounded-full bg-[#E3F6E8] px-3 py-1 font-bold text-[#1E5631]">
                Super Admin
              </span>
            </div>
          </section>
        )}

        {activeTab === "notifications" && (
          <section className="max-w-2xl rounded-2xl border border-[#DCE3DB] bg-white p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <Bell className="h-5 w-5 text-[#2C6B3F]" />
              Operational Alerts
            </h2>
            <div className="flex items-start justify-between gap-4 border-t border-[#EEF2EE] pt-4">
              <div>
                <p className="text-sm font-bold text-ink">
                  Daily Payout &amp; Verification Summary Email
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Send end-of-day summary of rescued portions and 10% commission
                  totals to ops@morselbite.id.
                </p>
              </div>
              <GreenSwitch
                checked={settings.emailDigest}
                label="Daily summary email"
                onChange={() =>
                  setSettings({
                    ...settings,
                    emailDigest: !settings.emailDigest,
                  })
                }
              />
            </div>
          </section>
        )}
      </div>

      {/* Sticky Bottom Action Footer matching Figma Admin Settings */}
      <div className="sticky bottom-0 -mx-4 sm:-mx-6 lg:-mx-8 border-t border-[#E5EAE4] bg-white px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="h-10 rounded-lg border border-[#D4DDD4] bg-white px-5 text-xs font-bold text-ink hover:bg-neutral-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-10 rounded-lg bg-[#2C6B3F] px-6 text-xs font-bold text-white shadow-2xs hover:bg-[#225632] transition cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
