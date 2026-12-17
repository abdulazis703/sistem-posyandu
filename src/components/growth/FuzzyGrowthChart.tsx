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
  getKbmGrams,
  KIA_REFERENCE_0_24_MONTHS,
} from "@/utils/fuzzyNutrition";
import { NutritionBadge } from "@/components/ui/badge";

export type FuzzyChartMetric = "kms" | "bbtb" | "bb" | "pb" | "imt" | "lk";
export type AgeBracket = "0-2" | "2-5" | "0-5";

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
  headCircumference?: number;
  fuzzy: GrowthFuzzyResult;
}

interface CurveSample extends ZScoreAnchor {
  xVal: number;
}

interface DynamicMetricConfig {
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
  getYValue: (p: FuzzyPlotPoint) => number | null;
  getZScore: (f: GrowthFuzzyResult) => number | null;
  getThreshold: (f: GrowthFuzzyResult) => { min: number; max: number; median: number };
  getInputLevel: (f: GrowthFuzzyResult) => string;
  getFinalStatus: (f: GrowthFuzzyResult) => string;
}

function getDynamicMetricConfig(
  metric: FuzzyChartMetric,
  bracket: AgeBracket
): DynamicMetricConfig {
  const is02 = bracket === "0-2";
  const is25 = bracket === "2-5";
  const ageMin = is25 ? 24 : 0;
  const ageMax = is02 ? 24 : 60;
  const ageTicks = is02
    ? [0, 3, 6, 9, 12, 15, 18, 21, 24]
    : is25
    ? [24, 30, 36, 42, 48, 54, 60]
    : [0, 6, 12, 18, 24, 36, 48, 60];
  const bracketLabel = is02 ? "0–2 Tahun" : is25 ? "2–5 Tahun" : "0–5 Tahun";

  switch (metric) {
    case "kms":
      return {
        chartTitle: `Kartu Menuju Sehat (KMS BB/U • ${bracketLabel})`,
        metricTitle: `Kartu Menuju Sehat — Berat Badan menurut Umur (${bracketLabel})`,
        shortInputLabel: "BB",
        shortOutputLabel: "Status KMS",
        unit: "kg",
        xAxisMode: "age",
        xMin: ageMin,
        xMax: ageMax,
        xTicks: ageTicks,
        xTickUnit: "Bln",
        xAxisLabel: `Usia Balita (${ageMin} – ${ageMax} Bulan)`,
        yAxisLabel: "Berat Badan (kg)",
        yMin: is25 ? 8 : 1,
        yMax: is02 ? 18 : 30,
        yTicks: is02 ? [2, 4, 6, 8, 10, 12, 14, 16, 18] : is25 ? [8, 12, 16, 20, 24, 28] : [2, 6, 10, 14, 18, 22, 26, 30],
        icon: "monitoring",
        getXValue: (p) => p.ageMonths,
        getYValue: (p) => Number(p.weight.toFixed(1)),
        getZScore: (f) => f.zScores.bbu,
        getThreshold: (f) => f.thresholds.bb,
        getInputLevel: (f) => f.inputClassification.beratBadan,
        getFinalStatus: (f) => f.statusGizi.bbu,
      };

    case "bbtb": {
      const hMin = is25 ? 65 : 45;
      const hMax = is02 ? 110 : 120;
      const hTicks = is02
        ? [45, 55, 65, 75, 85, 95, 105, 110]
        : is25
        ? [65, 75, 85, 95, 105, 115, 120]
        : [45, 55, 65, 75, 85, 95, 105, 115, 120];
      const indicatorName = is02 ? "BB/PB" : "BB/TB";
      return {
        chartTitle: `Kurva ${indicatorName} (${bracketLabel} • Buku KIA 2024)`,
        metricTitle: `Berat Badan menurut ${is02 ? "Panjang" : "Tinggi"} Badan (${indicatorName} • ${bracketLabel})`,
        shortInputLabel: indicatorName,
        shortOutputLabel: `Status ${indicatorName}`,
        unit: "kg",
        xAxisMode: "height",
        xMin: hMin,
        xMax: hMax,
        xTicks: hTicks,
        xTickUnit: "cm",
        xAxisLabel: `${is02 ? "Panjang" : "Tinggi"} Badan (${hMin} – ${hMax} cm)`,
        yAxisLabel: "Berat Badan (kg)",
        yMin: is25 ? 5 : 1,
        yMax: is02 ? 25 : 32,
        yTicks: is02 ? [2, 6, 10, 14, 18, 22] : [6, 10, 14, 18, 22, 26, 30],
        icon: "accessibility_new",
        getXValue: (p) => p.height,
        getYValue: (p) => Number(p.weight.toFixed(1)),
        getZScore: (f) => f.zScores.bbtb,
        getThreshold: (f) => f.thresholds.bbtb,
        getInputLevel: (f) => f.inputClassification.bbtb,
        getFinalStatus: (f) => f.statusGizi.bbtb,
      };
    }

    case "bb":
      return {
        chartTitle: `Kurva BB/U (${bracketLabel} • Buku KIA 2024)`,
        metricTitle: `Berat Badan menurut Umur (BB/U • ${bracketLabel})`,
        shortInputLabel: "BB",
        shortOutputLabel: "Status BB/U",
        unit: "kg",
        xAxisMode: "age",
        xMin: ageMin,
        xMax: ageMax,
        xTicks: ageTicks,
        xTickUnit: "Bln",
        xAxisLabel: `Usia Balita (${ageMin} – ${ageMax} Bulan)`,
        yAxisLabel: "Berat Badan (kg)",
        yMin: is25 ? 8 : 1,
        yMax: is02 ? 18 : 30,
        yTicks: is02 ? [2, 4, 6, 8, 10, 12, 14, 16, 18] : is25 ? [8, 12, 16, 20, 24, 28] : [2, 6, 10, 14, 18, 22, 26, 30],
        icon: "monitor_weight",
        getXValue: (p) => p.ageMonths,
        getYValue: (p) => Number(p.weight.toFixed(1)),
        getZScore: (f) => f.zScores.bbu,
        getThreshold: (f) => f.thresholds.bb,
        getInputLevel: (f) => f.inputClassification.beratBadan,
        getFinalStatus: (f) => f.statusGizi.bbu,
      };

    case "pb": {
      const pbLabel = is02 ? "PB/U" : is25 ? "TB/U" : "PB/TB/U";
      return {
        chartTitle: `Kurva ${pbLabel} (${bracketLabel} • Buku KIA 2024)`,
        metricTitle: `${is02 ? "Panjang" : is25 ? "Tinggi" : "Panjang / Tinggi"} Badan menurut Umur (${pbLabel} • ${bracketLabel})`,
        shortInputLabel: is02 ? "PB" : is25 ? "TB" : "PB/TB",
        shortOutputLabel: `Status ${pbLabel}`,
        unit: "cm",
        xAxisMode: "age",
        xMin: ageMin,
        xMax: ageMax,
        xTicks: ageTicks,
        xTickUnit: "Bln",
        xAxisLabel: `Usia Balita (${ageMin} – ${ageMax} Bulan)`,
        yAxisLabel: `${is02 ? "Panjang" : "Tinggi"} Badan (cm)`,
        yMin: is25 ? 74 : 40,
        yMax: is02 ? 98 : 128,
        yTicks: is02 ? [45, 55, 65, 75, 85, 95] : is25 ? [75, 85, 95, 105, 115, 125] : [45, 60, 75, 90, 105, 120],
        icon: "straighten",
        getXValue: (p) => p.ageMonths,
        getYValue: (p) => Number(p.height.toFixed(1)),
        getZScore: (f) => f.zScores.pbu,
        getThreshold: (f) => f.thresholds.pb,
        getInputLevel: (f) => f.inputClassification.panjangBadan,
        getFinalStatus: (f) => f.statusGizi.pbu,
      };
    }

    case "imt":
      return {
        chartTitle: `Kurva IMT/U (${bracketLabel} • Buku KIA 2024)`,
        metricTitle: `Indeks Massa Tubuh menurut Umur (IMT/U • ${bracketLabel})`,
        shortInputLabel: "IMT",
        shortOutputLabel: "Status IMT/U",
        unit: "kg/m²",
        xAxisMode: "age",
        xMin: ageMin,
        xMax: ageMax,
        xTicks: ageTicks,
        xTickUnit: "Bln",
        xAxisLabel: `Usia Balita (${ageMin} – ${ageMax} Bulan)`,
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
      };

    case "lk":
      return {
        chartTitle: `Kurva Lingkar Kepala / Umur (LK/U • ${bracketLabel})`,
        metricTitle: `Lingkar Kepala menurut Umur (LK/U • ${bracketLabel})`,
        shortInputLabel: "LK",
        shortOutputLabel: "Status LK/U",
        unit: "cm",
        xAxisMode: "age",
        xMin: ageMin,
        xMax: ageMax,
        xTicks: ageTicks,
        xTickUnit: "Bln",
        xAxisLabel: `Usia Balita (${ageMin} – ${ageMax} Bulan)`,
        yAxisLabel: "Lingkar Kepala (cm)",
        yMin: is25 ? 42 : 30,
        yMax: is02 ? 53 : 56,
        yTicks: is02 ? [30, 34, 38, 42, 46, 50] : is25 ? [42, 45, 48, 51, 54] : [30, 34, 38, 42, 46, 50, 54],
        icon: "face",
        getXValue: (p) => p.ageMonths,
        getYValue: (p) => (p.headCircumference && p.headCircumference > 0 ? Number(p.headCircumference.toFixed(1)) : null),
        getZScore: (f) => f.zScores.lku,
        getThreshold: (f) => f.thresholds.lku,
        getInputLevel: (f) => f.inputClassification.lingkarKepala || "Belum Diukur",
        getFinalStatus: (f) => f.statusGizi.lku || "Belum Diukur",
      };
  }
}

function buildPlotPoints(
  child: Child,
  exams: ExamRecord[] | undefined,
  gender: "L" | "P"
): FuzzyPlotPoint[] {
  const ageMonths = Math.max(0, Math.min(60, child.ageMonths || 0));
  const weight = child.weight || 0;
  const height = child.height || 0;
  const lk = child.headCircumference;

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
        headCircumference: ex.headCircumference ?? lk,
        fuzzy: analyzeGrowthFuzzy({
          ageMonths: ex.ageMonths,
          gender,
          weightKg: ex.weight,
          heightCm: ex.height,
          headCircumferenceCm: ex.headCircumference ?? lk,
        }),
      }));
    }
  }

  // Fallback: lintasan historis proporsional 0..ageMonths saat belum ada log riwayat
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
        headCircumference: lk,
        fuzzy: analyzeGrowthFuzzy({
          ageMonths: m,
          gender,
          weightKg: weight,
          heightCm: height,
          headCircumferenceCm: lk,
        }),
      };
    }

    const factor = ageMonths > 0 ? (m === 0 ? 0.25 : m / ageMonths) : 0;
    const baseW = gender === "P" ? 3.1 : 3.2;
    const baseH = gender === "P" ? 49.0 : 49.8;
    const baseLk = gender === "P" ? 33.9 : 34.5;
    const simWeight = Number((baseW + (weight - baseW) * Math.pow(factor, 0.78)).toFixed(1));
    const simHeight = Number((baseH + (height - baseH) * Math.pow(factor, 0.72)).toFixed(1));
    const simLk = lk && lk > 0 ? Number((baseLk + (lk - baseLk) * Math.pow(factor, 0.65)).toFixed(1)) : undefined;

    return {
      ageMonths: m,
      date: `Usia ${m} Bln`,
      weight: simWeight,
      height: simHeight,
      headCircumference: simLk,
      fuzzy: analyzeGrowthFuzzy({
        ageMonths: m,
        gender,
        weightKg: simWeight,
        heightCm: simHeight,
        headCircumferenceCm: simLk,
      }),
    };
  });
}

function formatZScore(z: number | null): string {
  if (z === null) return "-";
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
  const gender: "L" | "P" = child.gender === "P" ? "P" : "L";
  const ageMonths = Math.max(0, Math.min(60, child.ageMonths || 0));

  // Otomatis pilih rentang usia 0-2 Tahun atau 2-5 Tahun sesuai umur anak
  const defaultBracket: AgeBracket = ageMonths <= 24 ? "0-2" : "2-5";
  const [selectedBracket, setSelectedBracket] = useState<AgeBracket>(defaultBracket);
  const [prevChildId, setPrevChildId] = useState(child.id);
  if (prevChildId !== child.id) {
    setPrevChildId(child.id);
    setSelectedBracket(defaultBracket);
  }

  const [showRefTable, setShowRefTable] = useState(false);

  const cfg = useMemo(
    () => getDynamicMetricConfig(metric, selectedBracket),
    [metric, selectedBracket]
  );

  const currentFuzzy = useMemo(
    () =>
      analyzeGrowthFuzzy({
        ageMonths,
        gender,
        weightKg: child.weight || 0,
        heightCm: child.height || 0,
        headCircumferenceCm: child.headCircumference,
      }),
    [ageMonths, gender, child.weight, child.height, child.headCircumference]
  );

  const plotPoints = useMemo(
    () => buildPlotPoints(child, exams, gender),
    [child, exams, gender]
  );

  const visiblePlotPoints = useMemo(() => {
    return plotPoints.filter((p) => {
      const y = cfg.getYValue(p);
      if (y === null) return false;
      const x = cfg.getXValue(p);
      return x >= cfg.xMin && x <= cfg.xMax;
    });
  }, [plotPoints, cfg]);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeIdx =
    hoveredIdx !== null && visiblePlotPoints[hoveredIdx]
      ? hoveredIdx
      : Math.max(0, visiblePlotPoints.length - 1);
  const activePoint = visiblePlotPoints[activeIdx];

  // Ambil kurva Z-Score sesuai gender, metrik, dan rentang xMin..xMax
  const curveSamples: CurveSample[] = useMemo(() => {
    const curves = WHO_ZSCORE_CURVES[gender];
    let raw: CurveSample[];
    if (metric === "bbtb") {
      raw = curves.bbtb.map((p) => ({ ...p, xVal: p.height }));
    } else if (metric === "lk") {
      raw = curves.lku.map((p) => ({ ...p, xVal: p.age }));
    } else if (metric === "bb" || metric === "kms") {
      raw = curves.bbu.map((p) => ({ ...p, xVal: p.age }));
    } else if (metric === "pb") {
      raw = curves.pbu.map((p) => ({ ...p, xVal: p.age }));
    } else {
      raw = curves.imtu.map((p) => ({ ...p, xVal: p.age }));
    }
    const filtered = raw.filter((s) => s.xVal >= cfg.xMin && s.xVal <= cfg.xMax);
    return filtered.length >= 2 ? filtered : raw;
  }, [gender, metric, cfg.xMin, cfg.xMax]);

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

  const bandPaths = useMemo(() => {
    if (metric === "lk") {
      // LK/U: < -2 SD (Mikrosefali), -2 SD..+2 SD (Normal), > +2 SD (Makrosefali)
      return {
        ltM3: buildBandPath(() => cfg.yMin, (s) => s.sd2Neg),
        m3ToM2: "",
        m2ToP1: buildBandPath((s) => s.sd2Neg, (s) => s.sd2Pos),
        p1ToP2: "",
        p2ToP3: buildBandPath((s) => s.sd2Pos, () => cfg.yMax),
        gtP3: "",
      };
    }
    return {
      ltM3: buildBandPath(() => cfg.yMin, (s) => s.sd3Neg),
      m3ToM2: buildBandPath((s) => s.sd3Neg, (s) => s.sd2Neg),
      m2ToP1: buildBandPath((s) => s.sd2Neg, (s) => s.sd1Pos),
      p1ToP2: buildBandPath((s) => s.sd1Pos, (s) => s.sd2Pos),
      p2ToP3: buildBandPath((s) => s.sd2Pos, (s) => s.sd3Pos),
      gtP3: buildBandPath((s) => s.sd3Pos, () => cfg.yMax),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curveSamples, metric, cfg.yMin, cfg.yMax, cfg.xMin, cfg.xMax]);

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

  const rightSdLabels = useMemo(() => {
    const last = curveSamples[curveSamples.length - 1];
    if (!last) return [];
    const raw =
      metric === "lk"
        ? [
            { label: "+3 SD", val: last.sd3Pos, color: "#9333EA" },
            { label: "+2 SD", val: last.sd2Pos, color: "#D97706" },
            { label: "0 SD", val: last.median, color: "#15803D" },
            { label: "-2 SD", val: last.sd2Neg, color: "#DC2626" },
            { label: "-3 SD", val: last.sd3Neg, color: "#991B1B" },
          ]
        : [
            { label: "+3 SD", val: last.sd3Pos, color: "#6B21A8" },
            { label: "+2 SD", val: last.sd2Pos, color: "#BE185D" },
            { label: "+1 SD", val: last.sd1Pos, color: "#A16207" },
            { label: "0 SD", val: last.median, color: "#15803D" },
            { label: "-1 SD", val: last.sd1Neg, color: "#166534" },
            { label: "-2 SD", val: last.sd2Neg, color: "#C2410C" },
            { label: "-3 SD", val: last.sd3Neg, color: "#B91C1C" },
          ];

    const mapped = raw.map((item) => ({ ...item, y: getY(item.val) }));
    for (let i = 1; i < mapped.length; i++) {
      if (mapped[i].y - mapped[i - 1].y < 11) {
        mapped[i].y = mapped[i - 1].y + 11;
      }
    }
    return mapped;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curveSamples, metric, cfg.yMin, cfg.yMax]);

  const sortedPlotPoints = useMemo(() => {
    if (cfg.xAxisMode === "height") {
      return [...visiblePlotPoints].sort((a, b) => a.height - b.height);
    }
    return visiblePlotPoints;
  }, [visiblePlotPoints, cfg.xAxisMode]);

  const childLinePath = sortedPlotPoints
    .map((p, i) => {
      const y = cfg.getYValue(p);
      if (y === null) return "";
      return `${i === 0 ? "M" : "L"} ${getX(cfg.getXValue(p)).toFixed(1)},${getY(y).toFixed(1)}`;
    })
    .filter(Boolean)
    .join(" ");

  // Ringkasan Tabel KMS (untuk tab KMS)
  const kmsRows = useMemo(() => {
    return plotPoints.map((p, idx) => {
      const prev = idx > 0 ? plotPoints[idx - 1] : null;
      const kbmGrams = getKbmGrams(p.ageMonths);
      const deltaGrams = prev ? Math.round((p.weight - prev.weight) * 1000) : null;
      const statusNT: "N (Naik)" | "T (Tidak Naik)" | "B (Baru)" =
        deltaGrams === null
          ? "B (Baru)"
          : deltaGrams >= kbmGrams
          ? "N (Naik)"
          : "T (Tidak Naik)";
      const asiEksklusif =
        p.ageMonths <= 6 ? "ASI Eksklusif (0–6 Bln)" : "MP-ASI + ASI";

      return {
        ageMonths: p.ageMonths,
        date: p.date,
        weight: p.weight,
        kbmGrams,
        deltaGrams,
        statusNT,
        asiEksklusif,
      };
    });
  }, [plotPoints]);

  const currentValue =
    metric === "imt"
      ? currentFuzzy.imt.toFixed(1)
      : metric === "pb"
      ? child.height
      : metric === "lk"
      ? child.headCircumference ?? "-"
      : child.weight;
  const currentZScore = cfg.getZScore(currentFuzzy);
  const currentZone =
    currentZScore !== null ? getKmsZoneInfoByZScore(currentZScore) : KMS_ZONES[2];
  const currentThreshold = cfg.getThreshold(currentFuzzy);
  const currentInputLevel = cfg.getInputLevel(currentFuzzy);
  const currentFinalStatus = cfg.getFinalStatus(currentFuzzy);

  // Gender-aware accent styling (Buku KIA 2024: Laki-laki Biru, Perempuan Pink)
  const genderTheme =
    gender === "L"
      ? {
          badgeBg: "bg-sky-50 text-sky-800 border-sky-200",
          dot: "bg-sky-600",
          iconBox: "bg-sky-50 text-sky-700 border-sky-200/80",
          lineStroke: "#1D4ED8",
          pointFill: "#1E3A8A",
          label: `Laki-laki • ${selectedBracket === "0-2" ? "0–2 Tahun" : selectedBracket === "2-5" ? "2–5 Tahun" : "0–5 Tahun"}`,
        }
      : {
          badgeBg: "bg-pink-50 text-pink-800 border-pink-200",
          dot: "bg-pink-600",
          iconBox: "bg-pink-50 text-pink-700 border-pink-200/80",
          lineStroke: "#BE185D",
          pointFill: "#9D174D",
          label: `Perempuan • ${selectedBracket === "0-2" ? "0–2 Tahun" : selectedBracket === "2-5" ? "2–5 Tahun" : "0–5 Tahun"}`,
        };

  const clipId = `kms-plot-clip-${metric}-${gender}-${selectedBracket}`;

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
              <strong>{child.height} cm</strong> • Lingkar Kepala:{" "}
              <strong>{child.headCircumference ? `${child.headCircumference} cm` : "Belum diukur"}</strong> • Klasifikasi:{" "}
              <strong>{currentInputLevel}</strong>
            </p>
          </div>
        </div>

        {/* Ringkasan Threshold & Fase Usia Fuzzy */}
        <div className="bg-slate-50/90 rounded-xl p-3.5 border border-slate-200/80 text-xs flex flex-col gap-1.5 min-w-[270px]">
          <div className="flex justify-between items-center gap-4 text-slate-600">
            <span>{metric === "lk" ? "Rentang Normal (-2 s/d +2 SD):" : "Rentang Normal (-2 s/d +1 SD):"}</span>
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
            <span>Kategori Usia KIA:</span>
            <strong className="text-slate-900 font-semibold">
              {ageMonths <= 24 ? "0–2 Tahun" : "2–5 Tahun"} ({currentFuzzy.dominantAgeGroup})
            </strong>
          </div>
        </div>
      </div>

      {/* Kontainer Grafik SVG KMS Warna-Warni */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3 border-b border-slate-100 gap-3">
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
              Pita warna Z-Score standar Buku KIA 2024 &amp; WHO. Arahkan atau klik titik ukur untuk detail &amp; crosshair.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switcher Rentang Usia 0-2 Thn / 2-5 Thn / 0-5 Thn */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-[11px] font-bold">
              {(
                [
                  { key: "0-2", label: "0–2 Tahun" },
                  { key: "2-5", label: "2–5 Tahun" },
                  { key: "0-5", label: "0–5 Tahun" },
                ] as { key: AgeBracket; label: string }[]
              ).map((b) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => setSelectedBracket(b.key)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    selectedBracket === b.key
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {activePoint && cfg.getYValue(activePoint) !== null && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 text-xs flex items-center gap-2 shrink-0">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white shadow-xs shrink-0"
                  style={{ backgroundColor: genderTheme.pointFill }}
                />
                <span className="text-slate-500 font-medium">
                  {cfg.xAxisMode === "height" ? `${activePoint.height} cm` : `${activePoint.ageMonths} Bln`}:
                </span>
                <strong className="text-slate-900 font-bold tabular-nums">
                  {cfg.getYValue(activePoint)} {cfg.unit}
                </strong>
                <span className="text-slate-400">
                  ({formatZScore(cfg.getZScore(activePoint.fuzzy))})
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Canvas Grafik + Interactive Hover Tooltip + Legenda Samping/Bawah */}
        <div className="flex flex-col xl:flex-row gap-4 items-stretch">
          <div className="flex-1 bg-slate-50/70 rounded-2xl p-3 sm:p-4 border border-slate-200/70 overflow-x-auto">
            {metric === "lk" && visiblePlotPoints.length === 0 ? (
              <div className="h-72 flex flex-col items-center justify-center text-center p-6 space-y-2">
                <span className="material-symbols-outlined text-4xl text-slate-400">face</span>
                <p className="text-sm font-bold text-slate-700">
                  Belum ada data pengukuran Lingkar Kepala (LK)
                </p>
                <p className="text-xs text-slate-500 max-w-md">
                  Catat ukuran Lingkar Kepala balita pada halaman Pemeriksaan untuk melihat plot pada kurva LK/U.
                </p>
              </div>
            ) : (
              <div className="relative min-w-[620px]">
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
                        floodColor={genderTheme.pointFill}
                        floodOpacity="0.35"
                      />
                    </filter>
                  </defs>

                  {/* Pita Area Warna-Warni KMS */}
                  <g clipPath={`url(#${clipId})`}>
                    {metric === "lk" ? (
                      <>
                        {/* > +2 SD: Kuning/Oranye Makrosefali */}
                        <path d={bandPaths.p2ToP3} fill="#FDE047" opacity="0.58" />
                        {/* -2 SD s/d +2 SD: Hijau Normal */}
                        <path d={bandPaths.m2ToP1} fill="#86EFAC" opacity="0.65" />
                        {/* < -2 SD: Merah Mikrosefali */}
                        <path d={bandPaths.ltM3} fill="#FCA5A5" opacity="0.62" />
                      </>
                    ) : (
                      <>
                        <path d={bandPaths.gtP3} fill={KMS_ZONES[5].fill} opacity="0.58" />
                        <path d={bandPaths.p2ToP3} fill={KMS_ZONES[4].fill} opacity="0.62" />
                        <path d={bandPaths.p1ToP2} fill={KMS_ZONES[3].fill} opacity="0.65" />
                        <path d={bandPaths.m2ToP1} fill={KMS_ZONES[2].fill} opacity="0.68" />
                        <path d={bandPaths.m3ToM2} fill={KMS_ZONES[1].fill} opacity="0.68" />
                        <path d={bandPaths.ltM3} fill={KMS_ZONES[0].fill} opacity="0.65" />
                      </>
                    )}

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

                    {/* Garis Batas Kurva SD Tipis */}
                    <path d={sdLines.sd3Pos} stroke="#1E293B" strokeWidth="1.1" opacity="0.8" />
                    <path d={sdLines.sd2Pos} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                    {metric !== "lk" && (
                      <path d={sdLines.sd1Pos} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                    )}
                    <path
                      d={sdLines.median}
                      stroke="#0F172A"
                      strokeWidth="1.5"
                      strokeDasharray="5 3"
                      opacity="0.9"
                    />
                    {metric !== "lk" && (
                      <path
                        d={sdLines.sd1Neg}
                        stroke="#334155"
                        strokeWidth="0.9"
                        strokeDasharray="3 3"
                        opacity="0.65"
                      />
                    )}
                    <path d={sdLines.sd2Neg} stroke="#1E293B" strokeWidth="1.2" opacity="0.85" />
                    <path d={sdLines.sd3Neg} stroke="#1E293B" strokeWidth="1.1" opacity="0.8" />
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

                  {/* Label Pita SD di Sisi Kanan */}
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

                  {/* Crosshair Putus-Putus ke Sumbu X & Y untuk Titik Aktif */}
                  {activePoint &&
                    (() => {
                      const yVal = cfg.getYValue(activePoint);
                      if (yVal === null) return null;
                      const ax = getX(cfg.getXValue(activePoint));
                      const ay = getY(yVal);
                      return (
                        <g>
                          <line
                            x1={ax}
                            y1={ay}
                            x2={ax}
                            y2={heightSvg - padBottom}
                            stroke={genderTheme.pointFill}
                            strokeWidth="1.4"
                            strokeDasharray="4 3"
                            opacity="0.85"
                          />
                          <line
                            x1={padLeft}
                            y1={ay}
                            x2={ax}
                            y2={ay}
                            stroke={genderTheme.pointFill}
                            strokeWidth="1.4"
                            strokeDasharray="4 3"
                            opacity="0.85"
                          />
                          <rect
                            x={padLeft - 42}
                            y={ay - 9}
                            width="38"
                            height="18"
                            rx="4"
                            fill={genderTheme.pointFill}
                          />
                          <text
                            x={padLeft - 23}
                            y={ay + 3.5}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="9.5"
                            fontWeight="700"
                          >
                            {yVal}
                          </text>
                          <rect
                            x={ax - 22}
                            y={heightSvg - padBottom + 4}
                            width="44"
                            height="17"
                            rx="4"
                            fill={genderTheme.pointFill}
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
                  {childLinePath && (
                    <path
                      d={childLinePath}
                      stroke={genderTheme.lineStroke}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  )}

                  {/* Titik Plot Pengukuran Balita */}
                  {sortedPlotPoints.map((p, i) => {
                    const yVal = cfg.getYValue(p);
                    if (yVal === null) return null;
                    const cx = getX(cfg.getXValue(p));
                    const cy = getY(yVal);
                    const originalIdx = visiblePlotPoints.indexOf(p);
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
                          <circle
                            cx={cx}
                            cy={cy}
                            r="10.5"
                            fill={genderTheme.lineStroke}
                            opacity="0.24"
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSelected ? "6.5" : "5"}
                          fill={genderTheme.pointFill}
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
                {hoveredIdx !== null && visiblePlotPoints[hoveredIdx] && (() => {
                  const p = visiblePlotPoints[hoveredIdx];
                  const yVal = cfg.getYValue(p);
                  if (yVal === null) return null;
                  const cx = getX(cfg.getXValue(p));
                  const cy = getY(yVal);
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
                            {yVal} {cfg.unit}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400">Z-Score:</span>
                          <span className="font-bold text-sky-300 tabular-nums">
                            {formatZScore(zVal)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-400">Rentang Normal:</span>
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
            )}
          </div>

          {/* Legenda Kotak Warna Zona KMS (otomatis turun ke bawah grafik pada mobile) */}
          <div className="xl:w-60 bg-slate-50/90 rounded-2xl p-4 border border-slate-200/80 flex flex-col justify-between gap-3 shrink-0">
            <div className="space-y-2.5">
              <h4 className="font-heading text-xs font-bold text-slate-800 uppercase tracking-wider">
                {metric === "lk" ? "Legenda Zona LK/U" : "Legenda Zona KMS"}
              </h4>

              {metric === "lk" ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2">
                  {[
                    { label: "Makrosefali", sd: "> +2 SD", fill: "#FDE047", stroke: "#CA8A04" },
                    { label: "Normal", sd: "-2 SD s/d +2 SD", fill: "#86EFAC", stroke: "#16A34A" },
                    { label: "Mikrosefali", sd: "< -2 SD", fill: "#FCA5A5", stroke: "#DC2626" },
                  ].map((z) => (
                    <div key={z.label} className="flex items-center gap-2 text-xs">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border shrink-0"
                        style={{ backgroundColor: z.fill, borderColor: z.stroke }}
                      />
                      <div className="min-w-0 leading-tight">
                        <span className="font-semibold text-slate-800 block">{z.label}</span>
                        <span className="text-[10px] text-slate-500">{z.sd}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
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
              )}
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-center gap-2 font-semibold" style={{ color: genderTheme.pointFill }}>
                <span
                  className="w-3 h-3 rounded-full border-2 border-white shadow-xs shrink-0"
                  style={{ backgroundColor: genderTheme.pointFill }}
                />
                <span>Titik Ukur Balita</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 border-t-2 border-dashed border-slate-800 shrink-0" />
                <span>Median (0 SD)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Ringkasan Tabel KMS (Khusus Tab KMS) */}
        {metric === "kms" && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="font-heading text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-emerald-600">
                  table_chart
                </span>
                <span>Ringkasan Tabel KMS (KBM, Status N/T &amp; ASI Eksklusif)</span>
              </h4>
              <span className="text-[11px] text-slate-500">
                N = Naik sesuai KBM • T = Tidak Naik / &lt; KBM
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/90">
              <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <th className="py-2.5 px-3.5">Umur (Bulan)</th>
                    <th className="py-2.5 px-3.5">Bulan Penimbangan</th>
                    <th className="py-2.5 px-3.5">BB (kg)</th>
                    <th className="py-2.5 px-3.5">KBM (gr)</th>
                    <th className="py-2.5 px-3.5">Selisih BB</th>
                    <th className="py-2.5 px-3.5">Status (N/T)</th>
                    <th className="py-2.5 px-3.5">ASI Eksklusif (0–6 Bln)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kmsRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3.5 font-bold text-slate-900">
                        {row.ageMonths} Bln
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">{row.date}</td>
                      <td className="py-2.5 px-3.5 font-bold text-slate-900 tabular-nums">
                        {row.weight} kg
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 tabular-nums">
                        {row.kbmGrams} gr
                      </td>
                      <td className="py-2.5 px-3.5 tabular-nums font-semibold text-slate-700">
                        {row.deltaGrams === null
                          ? "-"
                          : `${row.deltaGrams >= 0 ? "+" : ""}${row.deltaGrams} gr`}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            row.statusNT === "N (Naik)"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                              : row.statusNT === "T (Tidak Naik)"
                              ? "bg-rose-100 text-rose-800 border-rose-200"
                              : "bg-sky-100 text-sky-800 border-sky-200"
                          }`}
                        >
                          {row.statusNT}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${
                            row.ageMonths <= 6
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200/70"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {row.asiEksklusif}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
          <span>
            Tema warna otomatis: {gender === "L" ? "Biru (Laki-laki)" : "Merah Muda (Perempuan)"} • Rentang{" "}
            {selectedBracket === "0-2" ? "0–2 Tahun" : selectedBracket === "2-5" ? "2–5 Tahun" : "0–5 Tahun"}
          </span>
          <span>Referensi: Buku KIA 2024 • WHO Child Growth Standards • Permenkes No. 2/2020</span>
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
                {currentZScore === null
                  ? "Belum ada pengukuran Lingkar Kepala. Petugas akan mencatat saat kunjungan Posyandu berikutnya."
                  : currentZScore >= -2 && currentZScore <= (metric === "lk" ? 2 : 1)
                  ? "Pertumbuhan berada di pita hijau (Normal / Gizi Baik). Pertahankan asupan gizi seimbang dan penimbangan rutin tiap bulan."
                  : currentZScore < -2
                  ? "Nilai berada di bawah -2 SD. Tingkatkan asupan protein hewani, energi padat gizi, dan konsultasikan ke petugas atau bidan Posyandu."
                  : "Nilai berada di atas batas normal. Atur porsi makan seimbang dan pantau pertumbuhan bersama petugas Posyandu."}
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
                Evaluasi Klinis Buku KIA 2024 • {currentFuzzy.dominantAgeGroup}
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

      {/* Collapsible Tabel Referensi Cepat (0–24 Bulan) — Halaman 130 Buku KIA 2024 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowRefTable((prev) => !prev)}
          aria-expanded={showRefTable}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">menu_book</span>
            </div>
            <div className="min-w-0">
              <h4 className="font-heading text-xs sm:text-sm font-bold text-slate-900">
                Tabel Referensi Cepat BB &amp; PB Ideal (0–24 Bulan)
              </h4>
              <p className="text-[11px] text-slate-500 truncate">
                Perbandingan Laki-laki vs Perempuan sesuai Buku KIA 2024 (Halaman 130)
              </p>
            </div>
          </div>

          <span
            className={`material-symbols-outlined text-[20px] text-slate-400 transition-transform duration-200 shrink-0 ${
              showRefTable ? "rotate-180 text-emerald-700" : ""
            }`}
          >
            expand_more
          </span>
        </button>

        {showRefTable && (
          <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[580px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <th className="py-2.5 px-3.5">Usia</th>
                    <th className="py-2.5 px-3.5 text-sky-800 bg-sky-50/60">BB Ideal (Laki-laki)</th>
                    <th className="py-2.5 px-3.5 text-sky-800 bg-sky-50/60">PB Ideal (Laki-laki)</th>
                    <th className="py-2.5 px-3.5 text-pink-800 bg-pink-50/60">BB Ideal (Perempuan)</th>
                    <th className="py-2.5 px-3.5 text-pink-800 bg-pink-50/60">PB Ideal (Perempuan)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {KIA_REFERENCE_0_24_MONTHS.map((row) => (
                    <tr key={row.ageMonth} className="hover:bg-slate-50/60">
                      <td className="py-2 px-3.5 font-bold text-slate-900">
                        {row.ageMonth} Bulan
                      </td>
                      <td className="py-2 px-3.5 text-slate-700 tabular-nums bg-sky-50/20">
                        {row.boysBb}
                      </td>
                      <td className="py-2 px-3.5 text-slate-700 tabular-nums bg-sky-50/20">
                        {row.boysPb}
                      </td>
                      <td className="py-2 px-3.5 text-slate-700 tabular-nums bg-pink-50/20">
                        {row.girlsBb}
                      </td>
                      <td className="py-2 px-3.5 text-slate-700 tabular-nums bg-pink-50/20">
                        {row.girlsPb}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
