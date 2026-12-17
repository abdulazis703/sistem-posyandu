import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "normal" | "warning" | "danger" | "neutral" | "brand" | "info" | "orange" | "pink" | "purple";
  dot?: boolean;
}

export function Badge({
  className,
  variant = "normal",
  dot = true,
  children,
  ...props
}: BadgeProps) {
  const variants = {
    normal: "bg-emerald-100 text-emerald-800 border-emerald-200/70",
    warning: "bg-yellow-100 text-yellow-800 border-yellow-200/70",
    orange: "bg-orange-100 text-orange-800 border-orange-200/70",
    danger: "bg-rose-100 text-rose-800 border-rose-200/70",
    pink: "bg-pink-100 text-pink-800 border-pink-200/70",
    purple: "bg-purple-100 text-purple-900 border-purple-200/70",
    neutral: "bg-slate-100 text-slate-700 border-slate-200/70",
    brand: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
    info: "bg-sky-100 text-sky-800 border-sky-200/70",
  };

  const dots = {
    normal: "bg-emerald-600",
    warning: "bg-yellow-600",
    orange: "bg-orange-600",
    danger: "bg-rose-600",
    pink: "bg-pink-600",
    purple: "bg-purple-700",
    neutral: "bg-slate-500",
    brand: "bg-emerald-600",
    info: "bg-sky-600",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border tracking-normal",
        variants[variant],
        className
      )}
      {...props}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dots[variant])} />}
      {children}
    </span>
  );
}

// Helper function untuk render status gizi & stunting balita dengan badge seragam (Permenkes 2/2020)
export function NutritionBadge({ status, className }: { status: string; className?: string }) {
  const s = status.trim().toLowerCase();

  // Ungu / Merah Tua: Obesitas
  if (s.includes("obesitas")) {
    return <Badge variant="purple" className={className}>{status}</Badge>;
  }

  // Pink: Gizi Lebih
  if (s === "gizi lebih" || s === "lebih") {
    return <Badge variant="pink" className={className}>{status}</Badge>;
  }

  // Danger (Merah): Gizi Buruk, Sangat Pendek, Berat Badan Sangat Kurang, Stunting, Mikrosefali
  if (
    s.includes("gizi buruk") ||
    s.includes("sangat pendek") ||
    s.includes("sangat kurang") ||
    s.includes("stunting") ||
    s.includes("severely") ||
    s.includes("risiko wasting") ||
    s.includes("buruk") ||
    s.includes("mikrosefali")
  ) {
    return <Badge variant="danger" className={className}>{status}</Badge>;
  }

  // Oranye: Gizi Kurang, Berat Badan Kurang, Kurang, Pendek
  if (
    s.includes("gizi kurang") ||
    s.includes("berat badan kurang") ||
    s === "kurang" ||
    s === "pendek" ||
    s.includes("stunted")
  ) {
    return <Badge variant="orange" className={className}>{status}</Badge>;
  }

  // Kuning / Warning: Berisiko Gizi Lebih, Risiko Berat Badan Lebih, Risiko Lebih, Makrosefali
  if (
    s.includes("berisiko") ||
    s.includes("risiko") ||
    s.includes("berat badan lebih") ||
    s.includes("makrosefali")
  ) {
    return <Badge variant="warning" className={className}>{status}</Badge>;
  }

  // Hijau / Normal: Normal, Berat Badan Normal, Gizi Baik, Tinggi
  if (
    s.includes("normal") ||
    s.includes("gizi baik") ||
    s === "tinggi"
  ) {
    return <Badge variant="normal" className={className}>{status}</Badge>;
  }

  return <Badge variant="neutral" className={className}>{status}</Badge>;
}

// Backward compatibility alias for StuntingBadge
export const StuntingBadge = NutritionBadge;
