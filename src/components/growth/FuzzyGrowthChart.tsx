"use client";

import React, { useMemo, useState } from "react";
import { Child, ExamRecord } from "@/lib/mockData";
import {
  WHO_STANDARDS,
  StandardPoint,
  analyzeGrowthFuzzy,
  GrowthFuzzyResult,
} from "@/utils/fuzzyNutrition";
import { NutritionBadge } from "@/components/ui/badge";

export type FuzzyChartMetric = "imt" | "pb" | "bb";

interface FuzzyGrowthChartProps {
  child: Child;
  metric: FuzzyChartMetric;
  exams?: ExamRecord[];
  role: "parent" | "staff";
  className?: string;
}

interface FuzzyPlotPoint {
  ageMonths: number;
  date: string;
  weight: number;
  height: number;
  fuzzy: GrowthFuzzyResult;
}

interface MetricConfig {
  chartTitle: string;
  metricTitle: string;
  shortInputLabel: string;
  shortOutputLabel: string;
  unit: string;
  yAxisLabel: string;
  yMin: number;
  yMax: number;
  yTicks: number[];
  icon: string;
  getStdMin: (s: StandardPoint) => number;
  getStdMax: (s: StandardPoint) => number;
  getValue: (p: FuzzyPlotPoint) => number;
  getThreshold: (f: GrowthFuzzyResult) => { min: number; max: number };
  getInputLevel: (f: GrowthFuzzyResult) => string;
  getFinalStatus: (f: GrowthFuzzyResult) => string;
}

const METRIC_CONFIG: Record<FuzzyChartMetric, MetricConfig> = {
  imt: {
    chartTitle: "Kurva IMT/U (Fuzzy Logic)",
    metricTitle: "Indeks Massa Tubuh (IMT/U)",
    shortInputLabel: "IMT",
    shortOutputLabel: "Status IMT/U",
    unit: "kg/m²",
    yAxisLabel: "IMT (kg/m²)",
    yMin: 10,
    yMax: 21,
    yTicks: [10, 12, 14, 16, 18, 20],
    icon: "query_stats",
    getStdMin: (s) => s.imtMin,
    getStdMax: (s) => s.imtMax,
    getValue: (p) => Number(p.fuzzy.imt.toFixed(1)),
    getThreshold: (f) => f.thresholds.imt,
    getInputLevel: (f) => f.inputClassification.imt,
    getFinalStatus: (f) => f.statusGizi.imtu,
  },
  pb: {
    chartTitle: "Kurva PB/U (Fuzzy Logic)",
    metricTitle: "Panjang / Tinggi Badan (PB/U)",
    shortInputLabel: "PB",
    shortOutputLabel: "Status PB/U",
    unit: "cm",
    yAxisLabel: "Panjang / Tinggi (cm)",
    yMin: 40,
    yMax: 125,
    yTicks: [45, 60, 75, 90, 105, 120],
    icon: "straighten",
    getStdMin: (s) => s.pbMin,
    getStdMax: (s) => s.pbMax,
    getValue: (p) => Number(p.height.toFixed(1)),
    getThreshold: (f) => f.thresholds.pb,
    getInputLevel: (f) => f.inputClassification.panjangBadan,
    getFinalStatus: (f) => f.statusGizi.pbu,
  },
  bb: {
    chartTitle: "Kurva BB/U (Fuzzy Logic)",
    metricTitle: "Berat Badan (BB/U)",
    shortInputLabel: "BB",
    shortOutputLabel: "Status BB/U",
    unit: "kg",
    yAxisLabel: "Berat Badan (kg)",
    yMin: 2,
    yMax: 23,
    yTicks: [4, 8, 12, 16, 20],
    icon: "monitor_weight",
    getStdMin: (s) => s.bbMin,
    getStdMax: (s) => s.bbMax,
    getValue: (p) => Number(p.weight.toFixed(1)),
    getThreshold: (f) => f.thresholds.bb,
    getInputLevel: (f) => f.inputClassification.beratBadan,
    getFinalStatus: (f) => f.statusGizi.bbu,
  },
};

function getStatusAccent(status: string): "danger" | "warning" | "normal" {
  const s = status.toLowerCase();
  if (
    s === "stunting" ||
    s.includes("risiko wasting") ||
    s.includes("risiko berat badan kurang") ||
    s === "kurang"
  ) {
    return "danger";
  }
  if (s.includes("lebih")) {
    return "warning";
  }
  return "normal";
}

function buildPlotPoints(
  child: Child,
  exams: ExamRecord[] | undefined,
  gender: "L" | "P"
): FuzzyPlotPoint[] {
  const ageMonths = Math.max(0, Math.min(60, child.ageMonths || 0));
  const weight = child.weight || 0;
  const height = child.height || 0;

  if (exams && exams.length > 0) {
    const sorted = [...exams]
      .filter((e) => e.weight > 0 && e.height > 0)
      .sort((a, b) => a.ageMonths - b.ageMonths || a.examDate.localeCompare(b.examDate));

    if (sorted.length > 0) {
      return sorted.map((ex) => ({
        ageMonths: Math.max(0, Math.min(60, ex.ageMonths)),
        date: ex.examDate,
        weight: ex.weight,
        height: ex.height,
        fuzzy: analyzeGrowthFuzzy({
          ageMonths: ex.ageMonths,
          gender,
          weightKg: ex.weight,
          heightCm: ex.height,
        }),
      }));
    }
  }

  // Fallback: bangun lintasan historis proporsional 0..ageMonths saat belum ada log riwayat
  const milestones = [0, 3, 6, 9, 12, 18, 24, 36, 48, 60].filter((m) => m <= ageMonths);
  if (!milestones.includes(ageMonths)) {
    milestones.push(ageMonths);
    milestones.sort((a, b) => a - b);
  }

  return milestones.map((m) => {
    if (m === ageMonths) {
      return {
        ageMonths: m,
        date: child.lastExamDate || "Pemeriksaan Terkini",
        weight,
        height,
        fuzzy: analyzeGrowthFuzzy({
          ageMonths: m,
          gender,
          weightKg: weight,
          heightCm: height,
        }),
      };
    }

    const factor = ageMonths > 0 ? (m === 0 ? 0.25 : m / ageMonths) : 0;
    const baseW = gender === "P" ? 3.1 : 3.2;
    const baseH = gender === "P" ? 49.0 : 49.8;
    const simWeight = Number((baseW + (weight - baseW) * Math.pow(factor, 0.78)).toFixed(1));
    const simHeight = Number((baseH + (height - baseH) * Math.pow(factor, 0.72)).toFixed(1));

    return {
      ageMonths: m,
      date: `Usia ${m} Bln`,
      weight: simWeight,
      height: simHeight,
      fuzzy: analyzeGrowthFuzzy({
        ageMonths: m,
        gender,
        weightKg: simWeight,
        heightCm: simHeight,
      }),
    };
  });
}

export function FuzzyGrowthChart({
  child,
  metric,
  exams,
  role,
  className = "",
}: FuzzyGrowthChartProps) {
  const cfg = METRIC_CONFIG[metric];
  const gender: "L" | "P" = child.gender === "P" ? "P" : "L";
  const ageMonths = Math.max(0, Math.min(60, child.ageMonths || 0));

  const currentFuzzy = useMemo(
    () =>
      analyzeGrowthFuzzy({
        ageMonths,
        gender,
        weightKg: child.weight || 0,
        heightCm: child.height || 0,
      }),
    [ageMonths, gender, child.weight, child.height]
  );

  const plotPoints = useMemo(
    () => buildPlotPoints(child, exams, gender),
    [child, exams, gender]
  );

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeIdx = hoveredIdx !== null ? hoveredIdx : Math.max(0, plotPoints.length - 1);
  const activePoint = plotPoints[activeIdx];

  const standards = WHO_STANDARDS[gender];

  // Dimensi SVG (0 - 60 Bulan)
  const width = 760;
  const heightSvg = 320;
  const padLeft = 56;
  const padRight = 56;
  const padTop = 28;
  const padBottom = 42;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = heightSvg - padTop - padBottom;
  const maxAge = 60;

  const getX = (m: number) => padLeft + (Math.max(0, Math.min(m, maxAge)) / maxAge) * plotWidth;
  const getY = (val: number) => {
    const clamped = Math.max(cfg.yMin, Math.min(val, cfg.yMax));
    return padTop + plotHeight - ((clamped - cfg.yMin) / (cfg.yMax - cfg.yMin)) * plotHeight;
  };

  // Zona Normal Fuzzy (min - max dari WHO_STANDARDS 0 - 60 bulan)
  const normalBandPath = useMemo(() => {
    const upper = standards.map(
      (s) => `${getX(s.age).toFixed(1)},${getY(cfg.getStdMax(s)).toFixed(1)}`
    );
    const lower = [...standards]
      .reverse()
      .map((s) => `${getX(s.age).toFixed(1)},${getY(cfg.getStdMin(s)).toFixed(1)}`);
    return `M ${upper.join(" L ")} L ${lower.join(" L ")} Z`;
  }, [standards, cfg]);

  const upperBoundaryPath = useMemo(
    () =>
      standards
        .map((s, i) => `${i === 0 ? "M" : "L"} ${getX(s.age).toFixed(1)},${getY(cfg.getStdMax(s)).toFixed(1)}`)
        .join(" "),
    [standards, cfg]
  );

  const lowerBoundaryPath = useMemo(
    () =>
      standards
        .map((s, i) => `${i === 0 ? "M" : "L"} ${getX(s.age).toFixed(1)},${getY(cfg.getStdMin(s)).toFixed(1)}`)
        .join(" "),
    [standards, cfg]
  );

  const childLinePath = plotPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${getX(p.ageMonths).toFixed(1)},${getY(cfg.getValue(p)).toFixed(1)}`)
    .join(" ");

  const monthTicks = [0, 6, 12, 18, 24, 36, 48, 60];

  const currentValue =
    metric === "imt"
      ? currentFuzzy.imt.toFixed(1)
      : metric === "pb"
      ? child.height
      : child.weight;
  const currentThreshold = cfg.getThreshold(currentFuzzy);
  const currentInputLevel = cfg.getInputLevel(currentFuzzy);
  const currentFinalStatus = cfg.getFinalStatus(currentFuzzy);
  const currentAccent = getStatusAccent(currentFinalStatus);

  const lastStd = standards[standards.length - 1];

  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {/* Kartu Ringkasan Metrik (Fuzzy Logic) */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 shrink-0">
            <span className="material-symbols-outlined text-[28px]">{cfg.icon}</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {cfg.metricTitle}
              </span>
              <NutritionBadge
                status={currentFinalStatus}
                className="text-[11px] font-bold"
              />
            </div>

            <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
              <span className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900">
                {currentValue}
              </span>
              <span className="text-sm font-semibold text-slate-500">{cfg.unit}</span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  currentAccent === "danger"
                    ? "bg-rose-50 text-rose-700 border-rose-200/70"
                    : currentAccent === "warning"
                    ? "bg-amber-50 text-amber-800 border-amber-200/70"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200/70"
                }`}
              >
                {cfg.shortInputLabel}: {currentInputLevel} • {cfg.shortOutputLabel}: {currentFinalStatus}
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-1">
              Berat Badan: <strong>{child.weight} kg</strong> • Panjang/Tinggi: <strong>{child.height} cm</strong>
            </p>
          </div>
        </div>

        {/* Ringkasan Threshold & Fase Usia Fuzzy */}
        <div className="bg-slate-50/90 rounded-xl p-3.5 border border-slate-200/80 text-xs flex flex-col gap-1.5 min-w-[260px]">
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>Rentang Normal Fuzzy ({ageMonths} Bln):</span>
            <strong className="text-emerald-700 font-bold tabular-nums">
              {currentThreshold.min} – {currentThreshold.max} {cfg.unit}
            </strong>
          </div>
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>Fase Usia Fuzzy:</span>
            <strong className="text-slate-900 font-semibold">
              {currentFuzzy.dominantAgeGroup}
            </strong>
          </div>
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>Metode Evaluasi:</span>
            <span className="text-slate-500 font-medium">Fuzzy Logic • Permenkes 2/2020</span>
          </div>
        </div>
      </div>

      {/* Kontainer Grafik SVG */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-heading text-base font-bold text-slate-900">
                {cfg.chartTitle}
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
                {gender === "L" ? "Laki-laki (0–60 Bln)" : "Perempuan (0–60 Bln)"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Zona hijau menunjukkan rentang normal ambang batas fuzzy (0–60 bulan). Arahkan kursor pada titik untuk detail.
            </p>
          </div>

          {activePoint && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2 text-xs flex items-center gap-2.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-500 font-medium">
                  {activePoint.ageMonths} Bln ({activePoint.fuzzy.dominantAgeGroup}):
                </span>
                <strong className="text-slate-900 font-bold tabular-nums">
                  {cfg.getValue(activePoint)} {cfg.unit}
                </strong>
                <span className="text-slate-300">•</span>
                <span className="font-semibold text-emerald-700">
                  {cfg.getFinalStatus(activePoint.fuzzy)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Canvas Grafik + Interactive Hover Tooltip */}
        <div className="bg-slate-50/70 rounded-2xl p-3 sm:p-5 border border-slate-200/70 overflow-x-auto">
          <div className="relative min-w-[620px]">
            <svg
              viewBox={`0 0 ${width} ${heightSvg}`}
              className="w-full h-72 sm:h-80 overflow-visible select-none"
              fill="none"
            >
              <defs>
                <filter id={`fuzzyPointGlow-${metric}`} x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#047857" floodOpacity="0.28" />
                </filter>
              </defs>

              {/* Grid Sumbu Y */}
              {cfg.yTicks.map((val) => {
                const y = getY(val);
                return (
                  <g key={`grid-y-${val}`}>
                    <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                    <text x={padLeft - 10} y={y + 4} textAnchor="end" fill="#64748B" fontSize="11" fontWeight="600">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Grid Sumbu X */}
              {monthTicks.map((m) => {
                const x = getX(m);
                return (
                  <g key={`grid-x-${m}`}>
                    <line x1={x} y1={padTop} x2={x} y2={heightSvg - padBottom} stroke="#E2E8F0" strokeDasharray="3 3" />
                    <text x={x} y={heightSvg - padBottom + 18} textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="600">
                      {m} Bln
                    </text>
                  </g>
                );
              })}

              {/* Zona Normal Fuzzy (min - max WHO_STANDARDS) */}
              <path d={normalBandPath} fill="#D1FAE5" opacity="0.75" />
              <path d={upperBoundaryPath} stroke="#10B981" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.9" />
              <path d={lowerBoundaryPath} stroke="#059669" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.9" />

              {/* Label Batas Atas & Bawah Zona Normal Fuzzy */}
              <text
                x={width - padRight + 6}
                y={getY(cfg.getStdMax(lastStd)) + 3}
                fill="#047857"
                fontSize="9.5"
                fontWeight="700"
              >
                Max ({cfg.getStdMax(lastStd)})
              </text>
              <text
                x={width - padRight + 6}
                y={getY(cfg.getStdMin(lastStd)) + 3}
                fill="#047857"
                fontSize="9.5"
                fontWeight="700"
              >
                Min ({cfg.getStdMin(lastStd)})
              </text>

              {/* Garis Tren Aktual Balita */}
              <path
                d={childLinePath}
                stroke="#0F766E"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />

              {/* Titik Data Aktual Balita */}
              {plotPoints.map((p, i) => {
                const cx = getX(p.ageMonths);
                const val = cfg.getValue(p);
                const cy = getY(val);
                const isSelected = hoveredIdx === i;
                const ptStatus = cfg.getFinalStatus(p.fuzzy);
                const accent = getStatusAccent(ptStatus);
                const dotFill =
                  accent === "danger" ? "#E11D48" : accent === "warning" ? "#D97706" : "#047857";

                return (
                  <g
                    key={`pt-${i}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(i)}
                  >
                    {isSelected && (
                      <circle cx={cx} cy={cy} r="10" fill={dotFill} opacity="0.22" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? "7" : "5.5"}
                      fill={dotFill}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      filter={`url(#fuzzyPointGlow-${metric})`}
                    />
                  </g>
                );
              })}

              {/* Sumbu X & Y Label */}
              <text
                x={padLeft + plotWidth / 2}
                y={heightSvg - 8}
                textAnchor="middle"
                fill="#475569"
                fontSize="11"
                fontWeight="bold"
              >
                Usia Balita (0 – 60 Bulan)
              </text>
              <text
                x={16}
                y={padTop + plotHeight / 2}
                textAnchor="middle"
                transform={`rotate(-90 16 ${padTop + plotHeight / 2})`}
                fill="#475569"
                fontSize="11"
                fontWeight="bold"
              >
                {cfg.yAxisLabel}
              </text>
            </svg>

            {/* Floating Hover Tooltip */}
            {hoveredIdx !== null && plotPoints[hoveredIdx] && (() => {
              const p = plotPoints[hoveredIdx];
              const cx = getX(p.ageMonths);
              const cy = getY(cfg.getValue(p));
              const leftPct = Math.max(12, Math.min(82, (cx / width) * 100));
              const topPct = Math.max(8, (cy / heightSvg) * 100);
              const th = cfg.getThreshold(p.fuzzy);
              const inputLvl = cfg.getInputLevel(p.fuzzy);
              const finalSt = cfg.getFinalStatus(p.fuzzy);
              const accent = getStatusAccent(finalSt);

              return (
                <div
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full pb-2"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                >
                  <div className="bg-slate-900 text-white rounded-xl p-3 shadow-lg border border-slate-800 text-xs min-w-[220px] space-y-1.5">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5">
                      <span className="font-bold text-white">Usia {p.ageMonths} Bulan</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300 text-[10px] font-semibold">
                        {p.fuzzy.dominantAgeGroup}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400">{cfg.shortInputLabel}:</span>
                      <span className="font-bold tabular-nums">
                        {cfg.getValue(p)} {cfg.unit} ({inputLvl})
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400">Normal Fuzzy:</span>
                      <span className="text-slate-200 tabular-nums">
                        {th.min} – {th.max} {cfg.unit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800">
                      <span className="text-slate-400">{cfg.shortOutputLabel}:</span>
                      <span
                        className={`font-bold ${
                          accent === "danger"
                            ? "text-rose-400"
                            : accent === "warning"
                            ? "text-amber-300"
                            : "text-emerald-400"
                        }`}
                      >
                        {finalSt}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">{p.date}</div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Legenda Minimalis */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-sm bg-emerald-200 border border-emerald-500/50" />
              <span>Zona Normal Fuzzy (Min – Max)</span>
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-teal-800">
              <span className="w-4 h-0.5 bg-teal-700 rounded-full" />
              <span>Tren Aktual Balita</span>
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Referensi: WHO_STANDARDS (0–60 Bln) • Permenkes No. 2/2020
          </span>
        </div>
      </div>

      {/* Ringkasan Rekomendasi / Tindak Lanjut */}
      {role === "parent" ? (
        <div className="bg-emerald-50/60 rounded-2xl p-4 sm:p-5 border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">nutrition</span>
            </div>
            <div>
              <h4 className="font-heading text-sm font-bold text-slate-900">
                Catatan Gizi ({currentFuzzy.dominantAgeGroup})
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {currentAccent === "normal"
                  ? "Pertumbuhan dalam rentang normal fuzzy. Lanjutkan asupan gizi seimbang dan timbang rutin tiap bulan."
                  : currentAccent === "danger"
                  ? "Nilai berada di bawah rentang normal fuzzy. Tingkatkan asupan protein hewani dan konsultasikan ke kader/bidan Posyandu."
                  : "Nilai berada di atas rentang normal fuzzy. Atur pola makan seimbang dan pantau pertumbuhan bersama kader Posyandu."}
              </p>
            </div>
          </div>
          <NutritionBadge status={currentFinalStatus} className="self-start sm:self-center shrink-0" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">medical_services</span>
            </div>
            <div>
              <h4 className="font-heading text-sm font-bold text-slate-900">
                Evaluasi Klinis Fuzzy • {currentFuzzy.dominantAgeGroup}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {cfg.shortInputLabel}: <strong>{currentInputLevel}</strong> ({currentValue} {cfg.unit}) • Rentang Normal: <strong>{currentThreshold.min}–{currentThreshold.max} {cfg.unit}</strong> • Status: <strong>{currentFinalStatus}</strong>
              </p>
            </div>
          </div>
          <NutritionBadge status={currentFinalStatus} className="self-start sm:self-center shrink-0" />
        </div>
      )}
    </div>
  );
}
