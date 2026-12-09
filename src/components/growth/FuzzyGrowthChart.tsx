"use client";

import React, { useMemo, useState } from "react";
import { Child, ExamRecord } from "@/lib/mockData";
import {
  WHO_ZSCORE_CURVES,
  KMS_ZONES,
  ZScoreAnchor,
  analyzeGrowthFuzzy,
  GrowthFuzzyResult,
  getKmsZoneInfoByZScore,
} from "@/utils/fuzzyNutrition";
import { NutritionBadge } from "@/components/ui/badge";

export type FuzzyChartMetric = "imt" | "pb" | "bb" | "bbtb";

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

interface CurveSample extends ZScoreAnchor {
  xVal: number;
}

interface MetricConfig {
  chartTitle: string;
  metricTitle: string;
  shortInputLabel: string;
  shortOutputLabel: string;
  unit: string;
  xAxisMode: "age" | "height";
  xMin: number;
  xMax: number;
  xTicks: number[];
  xTickUnit: string;
  xAxisLabel: string;
  yAxisLabel: string;
  yMin: number;
  yMax: number;
  yTicks: number[];
  icon: string;
  getXValue: (p: FuzzyPlotPoint) => number;
  getYValue: (p: FuzzyPlotPoint) => number;
  getZScore: (f: GrowthFuzzyResult) => number;
  getThreshold: (f: GrowthFuzzyResult) => { min: number; max: number; median: number };
  getInputLevel: (f: GrowthFuzzyResult) => string;
  getFinalStatus: (f: GrowthFuzzyResult) => string;
}

const METRIC_CONFIG: Record<FuzzyChartMetric, MetricConfig> = {
  imt: {
    chartTitle: "Kurva KMS IMT/U (WHO & Permenkes 2/2020)",
    metricTitle: "Indeks Massa Tubuh menurut Umur (IMT/U)",
    shortInputLabel: "IMT",
    shortOutputLabel: "Status IMT/U",
    unit: "kg/m²",
    xAxisMode: "age",
    xMin: 0,
    xMax: 60,
    xTicks: [0, 6, 12, 18, 24, 36, 48, 60],
    xTickUnit: "Bln",
    xAxisLabel: "Usia Balita (0 – 60 Bulan)",
    yAxisLabel: "IMT (kg/m²)",
    yMin: 9,
    yMax: 24,
    yTicks: [10, 12, 14, 16, 18, 20, 22, 24],
    icon: "query_stats",
    getXValue: (p) => p.ageMonths,
    getYValue: (p) => Number(p.fuzzy.imt.toFixed(1)),
    getZScore: (f) => f.zScores.imtu,
    getThreshold: (f) => f.thresholds.imt,
    getInputLevel: (f) => f.inputClassification.imt,
    getFinalStatus: (f) => f.statusGizi.imtu,
  },
  pb: {
    chartTitle: "Kurva KMS PB/TB/U (WHO & Permenkes 2/2020)",
    metricTitle: "Panjang / Tinggi Badan menurut Umur (PB/U)",
    shortInputLabel: "PB/TB",
    shortOutputLabel: "Status PB/U",
    unit: "cm",
    xAxisMode: "age",
    xMin: 0,
    xMax: 60,
    xTicks: [0, 6, 12, 18, 24, 36, 48, 60],
    xTickUnit: "Bln",
    xAxisLabel: "Usia Balita (0 – 60 Bulan)",
    yAxisLabel: "Panjang / Tinggi (cm)",
    yMin: 40,
    yMax: 128,
    yTicks: [45, 60, 75, 90, 105, 120],
    icon: "straighten",
    getXValue: (p) => p.ageMonths,
    getYValue: (p) => Number(p.height.toFixed(1)),
    getZScore: (f) => f.zScores.pbu,
    getThreshold: (f) => f.thresholds.pb,
    getInputLevel: (f) => f.inputClassification.panjangBadan,
    getFinalStatus: (f) => f.statusGizi.pbu,
  },
  bb: {
    chartTitle: "Kurva KMS BB/U (WHO & Permenkes 2/2020)",
    metricTitle: "Berat Badan menurut Umur (BB/U)",
    shortInputLabel: "BB",
    shortOutputLabel: "Status BB/U",
    unit: "kg",
    xAxisMode: "age",
    xMin: 0,
    xMax: 60,
    xTicks: [0, 6, 12, 18, 24, 36, 48, 60],
    xTickUnit: "Bln",
    xAxisLabel: "Usia Balita (0 – 60 Bulan)",
    yAxisLabel: "Berat Badan (kg)",
    yMin: 1,
    yMax: 30,
    yTicks: [2, 6, 10, 14, 18, 22, 26, 30],
    icon: "monitor_weight",
    getXValue: (p) => p.ageMonths,
    getYValue: (p) => Number(p.weight.toFixed(1)),
    getZScore: (f) => f.zScores.bbu,
    getThreshold: (f) => f.thresholds.bb,
    getInputLevel: (f) => f.inputClassification.beratBadan,
    getFinalStatus: (f) => f.statusGizi.bbu,
  },
  bbtb: {
    chartTitle: "Kurva KMS BB/TB (WHO & Permenkes 2/2020)",
    metricTitle: "Berat Badan menurut Tinggi Badan (BB/TB)",
    shortInputLabel: "BB/TB",
    shortOutputLabel: "Status BB/TB",
    unit: "kg",
    xAxisMode: "height",
    xMin: 45,
    xMax: 120,
    xTicks: [45, 55, 65, 75, 85, 95, 105, 115, 120],
    xTickUnit: "cm",
    xAxisLabel: "Panjang / Tinggi Badan (45 – 120 cm)",
    yAxisLabel: "Berat Badan (kg)",
    yMin: 1,
    yMax: 32,
    yTicks: [2, 6, 10, 14, 18, 22, 26, 30],
    icon: "accessibility_new",
    getXValue: (p) => p.height,
    getYValue: (p) => Number(p.weight.toFixed(1)),
    getZScore: (f) => f.zScores.bbtb,
    getThreshold: (f) => f.thresholds.bbtb,
    getInputLevel: (f) => f.inputClassification.bbtb,
    getFinalStatus: (f) => f.statusGizi.bbtb,
  },
};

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

function formatZScore(z: number): string {
  const sign = z > 0 ? "+" : "";
  return `${sign}${z.toFixed(2)} SD`;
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

  // Ambil kurva Z-Score sesuai gender & metrik
  const curveSamples: CurveSample[] = useMemo(() => {
    const curves = WHO_ZSCORE_CURVES[gender];
    if (metric === "bbtb") {
      return curves.bbtb.map((p) => ({ ...p, xVal: p.height }));
    }
    const agePoints = metric === "bb" ? curves.bbu : metric === "pb" ? curves.pbu : curves.imtu;
    return agePoints.map((p) => ({ ...p, xVal: p.age }));
  }, [gender, metric]);

  // Dimensi SVG
  const width = 760;
  const heightSvg = 350;
  const padLeft = 56;
  const padRight = 64;
  const padTop = 24;
  const padBottom = 46;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = heightSvg - padTop - padBottom;

  const getX = (xVal: number) => {
    const clamped = Math.max(cfg.xMin, Math.min(xVal, cfg.xMax));
    return padLeft + ((clamped - cfg.xMin) / (cfg.xMax - cfg.xMin)) * plotWidth;
  };

  const getY = (val: number) => {
    const clamped = Math.max(cfg.yMin, Math.min(val, cfg.yMax));
    return padTop + plotHeight - ((clamped - cfg.yMin) / (cfg.yMax - cfg.yMin)) * plotHeight;
  };

  // Helper membangun path pita area di antara 2 garis (lower -> upper)
  const buildBandPath = (
    getLowerVal: (s: CurveSample) => number,
    getUpperVal: (s: CurveSample) => number
  ) => {
    const upper = curveSamples.map(
      (s) => `${getX(s.xVal).toFixed(1)},${getY(getUpperVal(s)).toFixed(1)}`
    );
    const lower = [...curveSamples]
      .reverse()
      .map((s) => `${getX(s.xVal).toFixed(1)},${getY(getLowerVal(s)).toFixed(1)}`);
    return `M ${upper.join(" L ")} L ${lower.join(" L ")} Z`;
  };

  const buildLinePath = (getVal: (s: CurveSample) => number) =>
    curveSamples
      .map((s, i) => `${i === 0 ? "M" : "L"} ${getX(s.xVal).toFixed(1)},${getY(getVal(s)).toFixed(1)}`)
      .join(" ");

  // 6 Pita Area KMS Warna-Warni
  const bandPaths = useMemo(
    () => ({
      ltM3: buildBandPath(() => cfg.yMin, (s) => s.sd3Neg),
      m3ToM2: buildBandPath((s) => s.sd3Neg, (s) => s.sd2Neg),
      m2ToP1: buildBandPath((s) => s.sd2Neg, (s) => s.sd1Pos),
      p1ToP2: buildBandPath((s) => s.sd1Pos, (s) => s.sd2Pos),
      p2ToP3: buildBandPath((s) => s.sd2Pos, (s) => s.sd3Pos),
      gtP3: buildBandPath((s) => s.sd3Pos, () => cfg.yMax),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curveSamples, cfg.yMin, cfg.yMax, cfg.xMin, cfg.xMax]
  );

  // Garis batas kurva SD tipis (hitam/gelap) + median
  const sdLines = useMemo(
    () => ({
      sd3Neg: buildLinePath((s) => s.sd3Neg),
      sd2Neg: buildLinePath((s) => s.sd2Neg),
      sd1Neg: buildLinePath((s) => s.sd1Neg),
      median: buildLinePath((s) => s.median),
      sd1Pos: buildLinePath((s) => s.sd1Pos),
      sd2Pos: buildLinePath((s) => s.sd2Pos),
      sd3Pos: buildLinePath((s) => s.sd3Pos),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curveSamples, cfg.yMin, cfg.yMax, cfg.xMin, cfg.xMax]
  );

  // Label SD di sisi kanan sumbu dengan anti-overlap sederhana
  const rightSdLabels = useMemo(() => {
    const last = curveSamples[curveSamples.length - 1];
    if (!last) return [];
    const raw = [
      { label: "+3 SD", val: last.sd3Pos, color: "#6B21A8" },
      { label: "+2 SD", val: last.sd2Pos, color: "#BE185D" },
      { label: "+1 SD", val: last.sd1Pos, color: "#A16207" },
      { label: "0 SD", val: last.median, color: "#15803D" },
      { label: "-1 SD", val: last.sd1Neg, color: "#166534" },
      { label: "-2 SD", val: last.sd2Neg, color: "#C2410C" },
      { label: "-3 SD", val: last.sd3Neg, color: "#B91C1C" },
    ].map((item) => ({ ...item, y: getY(item.val) }));

    // Pastikan jarak antar label minimal 11px
    for (let i = 1; i < raw.length; i++) {
      if (raw[i].y - raw[i - 1].y < 11) {
        raw[i].y = raw[i - 1].y + 11;
      }
    }
    return raw;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curveSamples, cfg.yMin, cfg.yMax]);

  const sortedPlotPoints = useMemo(() => {
    if (cfg.xAxisMode === "height") {
      return [...plotPoints].sort((a, b) => a.height - b.height);
    }
    return plotPoints;
  }, [plotPoints, cfg.xAxisMode]);

  const childLinePath = sortedPlotPoints
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"} ${getX(cfg.getXValue(p)).toFixed(1)},${getY(cfg.getYValue(p)).toFixed(1)}`
    )
    .join(" ");

  const currentValue =
    metric === "imt"
      ? currentFuzzy.imt.toFixed(1)
      : metric === "pb"
      ? child.height
      : child.weight;
  const currentZScore = cfg.getZScore(currentFuzzy);
  const currentZone = getKmsZoneInfoByZScore(currentZScore);
  const currentThreshold = cfg.getThreshold(currentFuzzy);
  const currentInputLevel = cfg.getInputLevel(currentFuzzy);
  const currentFinalStatus = cfg.getFinalStatus(currentFuzzy);

  // Gender-aware accent styling
  const genderTheme =
    gender === "L"
      ? {
          badgeBg: "bg-sky-50 text-sky-800 border-sky-200",
          dot: "bg-sky-500",
          iconBox: "bg-sky-50 text-sky-700 border-sky-200/80",
          label: `Laki-laki (${cfg.xMin}–${cfg.xMax} ${cfg.xTickUnit})`,
        }
      : {
          badgeBg: "bg-pink-50 text-pink-800 border-pink-200",
          dot: "bg-pink-500",
          iconBox: "bg-pink-50 text-pink-700 border-pink-200/80",
          label: `Perempuan (${cfg.xMin}–${cfg.xMax} ${cfg.xTickUnit})`,
        };

  const clipId = `kms-plot-clip-${metric}-${gender}`;

  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {/* Kartu Ringkasan Metrik (Z-Score & Fuzzy Logic) */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center border shrink-0 ${genderTheme.iconBox}`}
          >
            <span className="material-symbols-outlined text-[28px]">{cfg.icon}</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {cfg.metricTitle}
              </span>
              <NutritionBadge status={currentFinalStatus} className="text-[11px] font-bold" />
            </div>

            <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
              <span className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900">
                {currentValue}
              </span>
              <span className="text-sm font-semibold text-slate-500">{cfg.unit}</span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${currentZone.badgeBg} ${currentZone.badgeText}`}
              >
                Z-Score: {formatZScore(currentZScore)}
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-1">
              Berat Badan: <strong>{child.weight} kg</strong> • Panjang/Tinggi:{" "}
              <strong>{child.height} cm</strong> • Klasifikasi:{" "}
              <strong>{currentInputLevel}</strong>
            </p>
          </div>
        </div>

        {/* Ringkasan Threshold & Fase Usia Fuzzy */}
        <div className="bg-slate-50/90 rounded-xl p-3.5 border border-slate-200/80 text-xs flex flex-col gap-1.5 min-w-[270px]">
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>Rentang Normal (-2 s/d +1 SD):</span>
            <strong className="text-emerald-700 font-bold tabular-nums">
              {currentThreshold.min} – {currentThreshold.max} {cfg.unit}
            </strong>
          </div>
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>Median Standar (0 SD):</span>
            <strong className="text-slate-900 font-semibold tabular-nums">
              {currentThreshold.median} {cfg.unit}
            </strong>
          </div>
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>Fase Usia Fuzzy:</span>
            <strong className="text-slate-900 font-semibold">
              {currentFuzzy.dominantAgeGroup}
            </strong>
          </div>
        </div>
      </div>

      {/* Kontainer Grafik SVG KMS Warna-Warni */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-heading text-base font-bold text-slate-900">
                {cfg.chartTitle}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${genderTheme.badgeBg}`}
              >
                <span className={`w-2 h-2 rounded-full ${genderTheme.dot}`} />
                {genderTheme.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Pita warna menunjukkan zona Z-Score standar KMS Kemenkes RI. Arahkan atau klik titik biru untuk detail &amp; crosshair.
            </p>
          </div>

          {activePoint && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2 text-xs flex items-center gap-2.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-900 border border-white shadow-xs shrink-0" />
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-500 font-medium">
                  {cfg.xAxisMode === "height"
                    ? `${activePoint.height} cm`
                    : `${activePoint.ageMonths} Bln`}
                  :
                </span>
                <strong className="text-slate-900 font-bold tabular-nums">
                  {cfg.getYValue(activePoint)} {cfg.unit}
                </strong>
                <span className="text-slate-400">
                  ({formatZScore(cfg.getZScore(activePoint.fuzzy))})
                </span>
                <span className="text-slate-300">•</span>
                <span className="font-bold text-slate-800">
                  {cfg.getFinalStatus(activePoint.fuzzy)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Canvas Grafik + Interactive Hover Tooltip + Legenda Samping/Bawah */}
        <div className="flex flex-col xl:flex-row gap-4 items-stretch">
          <div className="flex-1 bg-slate-50/70 rounded-2xl p-3 sm:p-4 border border-slate-200/70 overflow-x-auto">
            <div className="relative min-w-[640px]">
              <svg
                viewBox={`0 0 ${width} ${heightSvg}`}
                className="w-full h-80 sm:h-[360px] overflow-visible select-none"
                fill="none"
              >
                <defs>
                  <clipPath id={clipId}>
                    <rect x={padLeft} y={padTop} width={plotWidth} height={plotHeight} rx="4" />
                  </clipPath>
                  <filter
                    id={`kmsPointGlow-${metric}`}
                    x="-30%"
                    y="-30%"
                    width="160%"
                    height="160%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="1.5"
                      stdDeviation="2"
                      floodColor="#1E3A8A"
                      floodOpacity="0.35"
                    />
                  </filter>
                </defs>

                {/* Pita Area Warna-Warni KMS (clipped to plot area) */}
                <g clipPath={`url(#${clipId})`}>
                  {/* > +3 SD: Ungu / Merah Tua (Obesitas) */}
                  <path d={bandPaths.gtP3} fill={KMS_ZONES[5].fill} opacity="0.58" />
                  {/* +2 SD s/d +3 SD: Pink (Gizi Lebih) */}
                  <path d={bandPaths.p2ToP3} fill={KMS_ZONES[4].fill} opacity="0.62" />
                  {/* +1 SD s/d +2 SD: Kuning (Berisiko Gizi Lebih) */}
                  <path d={bandPaths.p1ToP2} fill={KMS_ZONES[3].fill} opacity="0.65" />
                  {/* -2 SD s/d +1 SD: Hijau (Gizi Baik / Normal) */}
                  <path d={bandPaths.m2ToP1} fill={KMS_ZONES[2].fill} opacity="0.68" />
                  {/* -3 SD s/d -2 SD: Oranye (Gizi Kurang) */}
                  <path d={bandPaths.m3ToM2} fill={KMS_ZONES[1].fill} opacity="0.68" />
                  {/* < -3 SD: Merah (Gizi Buruk) */}
                  <path d={bandPaths.ltM3} fill={KMS_ZONES[0].fill} opacity="0.65" />

                  {/* Grid Sumbu Y */}
                  {cfg.yTicks.map((val) => {
                    const y = getY(val);
                    return (
                      <line
                        key={`grid-y-${val}`}
                        x1={padLeft}
                        y1={y}
                        x2={width - padRight}
                        y2={y}
                        stroke="#FFFFFF"
                        strokeOpacity="0.55"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Grid Sumbu X */}
                  {cfg.xTicks.map((xTick) => {
                    const x = getX(xTick);
                    return (
                      <line
                        key={`grid-x-${xTick}`}
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={heightSvg - padBottom}
                        stroke="#FFFFFF"
                        strokeOpacity="0.55"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Garis Batas Kurva SD Hitam/Gelap Tipis */}
                  <path d={sdLines.sd3Pos} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                  <path d={sdLines.sd2Pos} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                  <path d={sdLines.sd1Pos} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                  <path
                    d={sdLines.median}
                    stroke="#0F172A"
                    strokeWidth="1.5"
                    strokeDasharray="5 3"
                    opacity="0.9"
                  />
                  <path
                    d={sdLines.sd1Neg}
                    stroke="#334155"
                    strokeWidth="0.9"
                    strokeDasharray="3 3"
                    opacity="0.65"
                  />
                  <path d={sdLines.sd2Neg} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                  <path d={sdLines.sd3Neg} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                </g>

                {/* Border Kotak Plot */}
                <rect
                  x={padLeft}
                  y={padTop}
                  width={plotWidth}
                  height={plotHeight}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  rx="4"
                />

                {/* Label Sumbu Y */}
                {cfg.yTicks.map((val) => (
                  <text
                    key={`lbl-y-${val}`}
                    x={padLeft - 8}
                    y={getY(val) + 4}
                    textAnchor="end"
                    fill="#475569"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {val}
                  </text>
                ))}

                {/* Label Sumbu X */}
                {cfg.xTicks.map((xTick) => (
                  <text
                    key={`lbl-x-${xTick}`}
                    x={getX(xTick)}
                    y={heightSvg - padBottom + 18}
                    textAnchor="middle"
                    fill="#475569"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {xTick} {cfg.xTickUnit}
                  </text>
                ))}

                {/* Label Pita SD di Sisi Kanan Sumbu Kurva */}
                {rightSdLabels.map((item) => (
                  <text
                    key={`sd-lbl-${item.label}`}
                    x={width - padRight + 6}
                    y={Math.max(padTop + 8, Math.min(heightSvg - padBottom - 2, item.y + 3))}
                    fill={item.color}
                    fontSize="9.5"
                    fontWeight="800"
                  >
                    {item.label}
                  </text>
                ))}

                {/* Garis Bantu Putus-Putus (Crosshair) ke Sumbu X & Y untuk Titik Aktif */}
                {activePoint && (() => {
                  const ax = getX(cfg.getXValue(activePoint));
                  const ay = getY(cfg.getYValue(activePoint));
                  return (
                    <g>
                      {/* Crosshair vertikal ke sumbu X */}
                      <line
                        x1={ax}
                        y1={ay}
                        x2={ax}
                        y2={heightSvg - padBottom}
                        stroke="#1E3A8A"
                        strokeWidth="1.4"
                        strokeDasharray="4 3"
                        opacity="0.85"
                      />
                      {/* Crosshair horizontal ke sumbu Y */}
                      <line
                        x1={padLeft}
                        y1={ay}
                        x2={ax}
                        y2={ay}
                        stroke="#1E3A8A"
                        strokeWidth="1.4"
                        strokeDasharray="4 3"
                        opacity="0.85"
                      />
                      {/* Pill nilai sumbu Y */}
                      <rect
                        x={padLeft - 42}
                        y={ay - 9}
                        width="38"
                        height="18"
                        rx="4"
                        fill="#1E3A8A"
                      />
                      <text
                        x={padLeft - 23}
                        y={ay + 3.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9.5"
                        fontWeight="700"
                      >
                        {cfg.getYValue(activePoint)}
                      </text>
                      {/* Pill nilai sumbu X */}
                      <rect
                        x={ax - 22}
                        y={heightSvg - padBottom + 4}
                        width="44"
                        height="17"
                        rx="4"
                        fill="#1E3A8A"
                      />
                      <text
                        x={ax}
                        y={heightSvg - padBottom + 15.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9.5"
                        fontWeight="700"
                      >
                        {cfg.getXValue(activePoint)} {cfg.xTickUnit}
                      </text>
                    </g>
                  );
                })()}

                {/* Garis Tren Pengukuran Balita */}
                <path
                  d={childLinePath}
                  stroke="#1E3A8A"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />

                {/* Titik Plot Pengukuran Balita (Bulatan Biru Tua Kontras) */}
                {sortedPlotPoints.map((p, i) => {
                  const cx = getX(cfg.getXValue(p));
                  const cy = getY(cfg.getYValue(p));
                  const originalIdx = plotPoints.indexOf(p);
                  const isSelected = activeIdx === originalIdx;

                  return (
                    <g
                      key={`pt-${i}`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(originalIdx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(originalIdx)}
                    >
                      {isSelected && (
                        <circle cx={cx} cy={cy} r="10.5" fill="#1D4ED8" opacity="0.24" />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? "6.5" : "5"}
                        fill="#1E3A8A"
                        stroke="#FFFFFF"
                        strokeWidth="2.2"
                        filter={`url(#kmsPointGlow-${metric})`}
                      />
                    </g>
                  );
                })}

                {/* Sumbu X & Y Title */}
                <text
                  x={padLeft + plotWidth / 2}
                  y={heightSvg - 4}
                  textAnchor="middle"
                  fill="#334155"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {cfg.xAxisLabel}
                </text>
                <text
                  x={14}
                  y={padTop + plotHeight / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 14 ${padTop + plotHeight / 2})`}
                  fill="#334155"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {cfg.yAxisLabel}
                </text>
              </svg>

              {/* Floating Hover Tooltip */}
              {hoveredIdx !== null && plotPoints[hoveredIdx] && (() => {
                const p = plotPoints[hoveredIdx];
                const cx = getX(cfg.getXValue(p));
                const cy = getY(cfg.getYValue(p));
                const leftPct = Math.max(14, Math.min(82, (cx / width) * 100));
                const topPct = Math.max(10, (cy / heightSvg) * 100);
                const th = cfg.getThreshold(p.fuzzy);
                const zVal = cfg.getZScore(p.fuzzy);
                const finalSt = cfg.getFinalStatus(p.fuzzy);

                return (
                  <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full pb-2"
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  >
                    <div className="bg-slate-900 text-white rounded-xl p-3 shadow-xl border border-slate-700 text-xs min-w-[235px] space-y-1.5">
                      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5">
                        <span className="font-bold text-white">
                          Usia {p.ageMonths} Bln • {p.height} cm
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-sky-300 text-[10px] font-semibold">
                          {p.fuzzy.dominantAgeGroup}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-400">{cfg.shortInputLabel}:</span>
                        <span className="font-bold tabular-nums">
                          {cfg.getYValue(p)} {cfg.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-400">Z-Score:</span>
                        <span className="font-bold text-sky-300 tabular-nums">
                          {formatZScore(zVal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-400">Normal (-2..+1 SD):</span>
                        <span className="text-slate-200 tabular-nums">
                          {th.min} – {th.max} {cfg.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800">
                        <span className="text-slate-400">{cfg.shortOutputLabel}:</span>
                        <span className="font-bold text-emerald-300">{finalSt}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">{p.date}</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Legenda Kotak Warna 6 Zona Status Gizi KMS */}
          <div className="xl:w-60 bg-slate-50/90 rounded-2xl p-4 border border-slate-200/80 flex flex-col justify-between gap-3 shrink-0">
            <div className="space-y-2.5">
              <h4 className="font-heading text-xs font-bold text-slate-800 uppercase tracking-wider">
                Legenda Zona KMS
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-1 gap-2">
                {[...KMS_ZONES].reverse().map((zone) => (
                  <div key={zone.key} className="flex items-center gap-2 text-xs">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border shrink-0"
                      style={{
                        backgroundColor: zone.fill,
                        borderColor: zone.stroke,
                      }}
                    />
                    <div className="min-w-0 leading-tight">
                      <span className="font-semibold text-slate-800 block truncate">
                        {zone.label}
                      </span>
                      <span className="text-[10px] text-slate-500">{zone.sdRange}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-center gap-2 font-semibold text-blue-900">
                <span className="w-3 h-3 rounded-full bg-blue-900 border-2 border-white shadow-xs shrink-0" />
                <span>Titik Ukur Balita</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 border-t-2 border-dashed border-slate-800 shrink-0" />
                <span>Median (0 SD)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
          <span>
            Kurva dibedakan otomatis untuk {gender === "L" ? "Laki-laki" : "Perempuan"} • Sumbu{" "}
            {cfg.xAxisMode === "height" ? "Tinggi Badan (45–120 cm)" : "Usia (0–60 Bulan)"}
          </span>
          <span>Referensi: WHO Child Growth Standards • Permenkes No. 2 Tahun 2020</span>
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
                {currentZScore >= -2 && currentZScore <= 1
                  ? "Pertumbuhan berada di pita hijau (Normal / Gizi Baik). Pertahankan asupan gizi seimbang dan penimbangan rutin tiap bulan."
                  : currentZScore < -2
                  ? "Nilai berada di bawah -2 SD. Tingkatkan asupan protein hewani, energi padat gizi, dan konsultasikan ke kader atau bidan Posyandu."
                  : "Nilai berada di atas +1 SD. Atur porsi makan seimbang, batasi gula berlebih, dan pantau pertumbuhan bersama kader Posyandu."}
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
                Evaluasi Klinis KMS &amp; Fuzzy • {currentFuzzy.dominantAgeGroup}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {cfg.shortInputLabel}: <strong>{currentValue} {cfg.unit}</strong> (Z-Score:{" "}
                <strong>{formatZScore(currentZScore)}</strong>) • Rentang Normal:{" "}
                <strong>
                  {currentThreshold.min}–{currentThreshold.max} {cfg.unit}
                </strong>{" "}
                • Status: <strong>{currentFinalStatus}</strong>
              </p>
            </div>
          </div>
          <NutritionBadge status={currentFinalStatus} className="self-start sm:self-center shrink-0" />
        </div>
      )}
    </div>
  );
}
