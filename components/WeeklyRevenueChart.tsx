"use client";

import { formatRupiah } from "@/lib/format";

export interface WeeklyPoint {
  label: string;
  amount: number;
}

interface WeeklyRevenueChartProps {
  points: WeeklyPoint[];
  subtitle?: string;
}

function formatAxisTick(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp ${jt.toFixed(1).replace(/\.0$/, "")}jt`;
  }
  if (value >= 1_000) {
    return `Rp ${Math.round(value / 1_000)}rb`;
  }
  return `Rp ${Math.round(value)}`;
}

export function WeeklyRevenueChart({
  points,
  subtitle = "Surplus food earnings (IDR)",
}: WeeklyRevenueChartProps) {
  const safePoints: WeeklyPoint[] =
    points.length >= 2
      ? points
      : [
          { label: "Week 1", amount: 0 },
          { label: "Week 2", amount: 0 },
          { label: "Week 3", amount: 0 },
          { label: "Week 4", amount: 0 },
        ];

  const maxRaw = Math.max(...safePoints.map((p) => p.amount), 10000);
  const niceMax = Math.ceil((maxRaw * 1.2) / 5000) * 5000;

  const width = 560;
  const height = 220;
  const padLeft = 68;
  const padRight = 32;
  const padTop = 44;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = safePoints.map((p, idx) => {
    const x =
      padLeft + (idx / Math.max(1, safePoints.length - 1)) * plotW;
    const ratio = Math.max(0, Math.min(1, p.amount / niceMax));
    const y = padTop + plotH * (1 - ratio);
    return { ...p, x, y };
  });

  // Build smooth cubic Bezier curve through points
  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${linePath} L ${last.x} ${padTop + plotH} L ${first.x} ${padTop + plotH} Z`;

  // Highlighted peak or latest point
  const highlight = coords.reduce(
    (best, curr) => (curr.amount >= best.amount ? curr : best),
    last
  );
  const tooltipX = Math.min(Math.max(highlight.x, padLeft + 52), width - 72);
  const tooltipY = Math.max(14, highlight.y - 34);

  const ticks = [0, 0.33, 0.66, 1].map((r) => ({
    value: niceMax * r,
    y: padTop + plotH * (1 - r),
  }));

  return (
    <div className="flex h-full flex-col justify-between rounded-[22px] border border-neutral-100 bg-white p-5 sm:p-6 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-base font-bold text-ink">
          Weekly Revenue Trend
        </h3>
        <span className="text-[11px] font-medium text-ink-muted">
          {subtitle}
        </span>
      </div>

      <div className="mt-3 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Weekly Revenue Trend Chart"
        >
          <defs>
            <linearGradient id="mitraRevArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E4618" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1E4618" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {ticks.map((tk, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                y1={tk.y}
                x2={width - padRight}
                y2={tk.y}
                stroke="#EFECE4"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tk.y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#9CA39A"
              >
                {formatAxisTick(tk.value)}
              </text>
            </g>
          ))}

          {/* Soft Sage/Forest Area Fill */}
          <path d={areaPath} fill="url(#mitraRevArea)" />

          {/* Smooth Forest Green Trend Curve */}
          <path
            d={linePath}
            fill="none"
            stroke="#1E4618"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {coords.map((pt, idx) => {
            const isHighlighted = pt.label === highlight.label;
            return (
              <g key={pt.label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHighlighted ? 5.5 : 4.5}
                  fill={isHighlighted ? "#1E4618" : "#FFFFFF"}
                  stroke="#1E4618"
                  strokeWidth="2.5"
                />
                <text
                  x={pt.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={idx === coords.length - 1 ? "700" : "500"}
                  fill={idx === coords.length - 1 ? "#191C1B" : "#7E877C"}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}

          {/* Floating Dark Forest Pill Callout matching Figma */}
          <g transform={`translate(${tooltipX}, ${tooltipY})`}>
            <rect
              x="-56"
              y="-12"
              width="112"
              height="24"
              rx="8"
              fill="#1E4618"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {formatRupiah(highlight.amount)}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
