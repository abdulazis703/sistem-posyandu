/**
 * Sistem Inferensi Fuzzy & Z-Score Antropometri Balita (0 - 60 Bulan)
 * Sesuai Standar Antropometri Anak Kemenkes RI (Permenkes No. 2 Tahun 2020)
 * & WHO Child Growth Standards (Laki-laki vs Perempuan)
 */

export type AgeGroup = 'Neonatal' | 'Infant Awal' | 'Infant Lanjut' | 'Toddler' | 'Preschool';
export type Level = 'Sangat Kurang' | 'Kurang' | 'Normal' | 'Risiko Lebih' | 'Lebih' | 'Obesitas';

export type StatusPBU = 'Sangat Pendek' | 'Pendek' | 'Normal' | 'Tinggi';
export type StatusBBU =
  | 'Berat Badan Sangat Kurang'
  | 'Berat Badan Kurang'
  | 'Berat Badan Normal'
  | 'Risiko Berat Badan Lebih';
export type StatusGizi6Zona =
  | 'Gizi Buruk'
  | 'Gizi Kurang'
  | 'Gizi Baik'
  | 'Berisiko Gizi Lebih'
  | 'Gizi Lebih'
  | 'Obesitas';

export type StatusIMTU = StatusGizi6Zona;
export type StatusBBTB = StatusGizi6Zona;
export type StatusLKU = 'Mikrosefali' | 'Normal' | 'Makrosefali';

export type KmsZoneKey = 'sd_lt_m3' | 'sd_m3_m2' | 'sd_m2_p1' | 'sd_p1_p2' | 'sd_p2_p3' | 'sd_gt_p3';

export interface KmsZoneInfo {
  key: KmsZoneKey;
  label: StatusGizi6Zona;
  sdRange: string;
  fill: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
}

export const KMS_ZONES: KmsZoneInfo[] = [
  {
    key: 'sd_lt_m3',
    label: 'Gizi Buruk',
    sdRange: '< -3 SD',
    fill: '#FCA5A5', // Merah
    stroke: '#DC2626',
    badgeBg: 'bg-red-100 border-red-200',
    badgeText: 'text-red-800',
  },
  {
    key: 'sd_m3_m2',
    label: 'Gizi Kurang',
    sdRange: '-3 SD s/d < -2 SD',
    fill: '#FDBA74', // Oranye
    stroke: '#EA580C',
    badgeBg: 'bg-orange-100 border-orange-200',
    badgeText: 'text-orange-800',
  },
  {
    key: 'sd_m2_p1',
    label: 'Gizi Baik',
    sdRange: '-2 SD s/d +1 SD',
    fill: '#86EFAC', // Hijau
    stroke: '#16A34A',
    badgeBg: 'bg-emerald-100 border-emerald-200',
    badgeText: 'text-emerald-800',
  },
  {
    key: 'sd_p1_p2',
    label: 'Berisiko Gizi Lebih',
    sdRange: '> +1 SD s/d +2 SD',
    fill: '#FDE047', // Kuning
    stroke: '#CA8A04',
    badgeBg: 'bg-yellow-100 border-yellow-200',
    badgeText: 'text-yellow-800',
  },
  {
    key: 'sd_p2_p3',
    label: 'Gizi Lebih',
    sdRange: '> +2 SD s/d +3 SD',
    fill: '#F9A8D4', // Merah Muda / Pink
    stroke: '#DB2777',
    badgeBg: 'bg-pink-100 border-pink-200',
    badgeText: 'text-pink-800',
  },
  {
    key: 'sd_gt_p3',
    label: 'Obesitas',
    sdRange: '> +3 SD',
    fill: '#C084FC', // Ungu / Merah Tua
    stroke: '#7E22CE',
    badgeBg: 'bg-purple-100 border-purple-200',
    badgeText: 'text-purple-900',
  },
];

export interface ZScoreAnchor {
  sd3Neg: number;
  sd2Neg: number;
  sd1Neg: number;
  median: number;
  sd1Pos: number;
  sd2Pos: number;
  sd3Pos: number;
}

export interface AgeZScorePoint extends ZScoreAnchor {
  age: number;
}

export interface HeightZScorePoint extends ZScoreAnchor {
  height: number;
}

export interface FuzzyGrowthParams {
  ageMonths: number; // Mendukung desimal, misal: 2.5
  gender: 'L' | 'P';
  weightKg: number;
  heightCm: number;
  headCircumferenceCm?: number;
}

export interface FuzzyThresholdRange {
  min: number; // -2 SD
  max: number; // +1 SD (atau +2 SD untuk PB/U)
  median: number;
}

export interface GrowthFuzzyResult {
  imt: number;
  dominantAgeGroup: AgeGroup;
  ageMemberships: Record<AgeGroup, number>;
  zScores: {
    bbu: number;
    pbu: number;
    imtu: number;
    bbtb: number;
    lku: number | null;
  };
  sdCurves: {
    bbu: ZScoreAnchor;
    pbu: ZScoreAnchor;
    imtu: ZScoreAnchor;
    bbtb: ZScoreAnchor;
    lku: ZScoreAnchor;
  };
  thresholds: {
    bb: FuzzyThresholdRange;
    pb: FuzzyThresholdRange;
    imt: FuzzyThresholdRange;
    bbtb: FuzzyThresholdRange;
    lku: FuzzyThresholdRange;
  };
  inputClassification: {
    panjangBadan: Level;
    beratBadan: Level;
    imt: Level;
    bbtb: Level;
    lingkarKepala: Level | null;
  };
  statusGizi: {
    pbu: StatusPBU;
    bbu: StatusBBU;
    imtu: StatusIMTU;
    bbtb: StatusBBTB;
    lku: StatusLKU | null;
  };
}

export interface StandardPoint {
  age: number;
  bbMin: number;
  bbMax: number;
  pbMin: number;
  pbMax: number;
  imtMin: number;
  imtMax: number;
}

// ============================================================================
// REFERENSI KURVA Z-SCORE WHO / PERMENKES RI NO. 2 TAHUN 2020
// ============================================================================

// 1. BB/U (Berat Badan menurut Umur, 0 - 60 Bulan, satuan kg)
const BBU_BOYS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 2.1,  sd2Neg: 2.5,  sd1Neg: 2.9,  median: 3.3,  sd1Pos: 3.9,  sd2Pos: 4.4,  sd3Pos: 5.0 },
  { age: 1,  sd3Neg: 2.9,  sd2Neg: 3.4,  sd1Neg: 3.9,  median: 4.5,  sd1Pos: 5.1,  sd2Pos: 5.8,  sd3Pos: 6.6 },
  { age: 2,  sd3Neg: 3.8,  sd2Neg: 4.3,  sd1Neg: 4.9,  median: 5.6,  sd1Pos: 6.3,  sd2Pos: 7.1,  sd3Pos: 8.0 },
  { age: 3,  sd3Neg: 4.4,  sd2Neg: 5.0,  sd1Neg: 5.7,  median: 6.4,  sd1Pos: 7.2,  sd2Pos: 8.0,  sd3Pos: 9.0 },
  { age: 4,  sd3Neg: 4.9,  sd2Neg: 5.6,  sd1Neg: 6.2,  median: 7.0,  sd1Pos: 7.8,  sd2Pos: 8.7,  sd3Pos: 9.7 },
  { age: 5,  sd3Neg: 5.3,  sd2Neg: 6.0,  sd1Neg: 6.7,  median: 7.5,  sd1Pos: 8.4,  sd2Pos: 9.3,  sd3Pos: 10.4 },
  { age: 6,  sd3Neg: 5.7,  sd2Neg: 6.4,  sd1Neg: 7.1,  median: 7.9,  sd1Pos: 8.8,  sd2Pos: 9.8,  sd3Pos: 10.9 },
  { age: 9,  sd3Neg: 6.4,  sd2Neg: 7.1,  sd1Neg: 8.0,  median: 8.9,  sd1Pos: 9.9,  sd2Pos: 11.0, sd3Pos: 12.3 },
  { age: 12, sd3Neg: 6.9,  sd2Neg: 7.7,  sd1Neg: 8.6,  median: 9.6,  sd1Pos: 10.8, sd2Pos: 12.0, sd3Pos: 13.3 },
  { age: 18, sd3Neg: 7.8,  sd2Neg: 8.8,  sd1Neg: 9.8,  median: 10.9, sd1Pos: 12.2, sd2Pos: 13.7, sd3Pos: 15.3 },
  { age: 24, sd3Neg: 8.6,  sd2Neg: 9.7,  sd1Neg: 10.8, median: 12.2, sd1Pos: 13.6, sd2Pos: 15.3, sd3Pos: 17.1 },
  { age: 36, sd3Neg: 10.0, sd2Neg: 11.3, sd1Neg: 12.7, median: 14.3, sd1Pos: 16.2, sd2Pos: 18.3, sd3Pos: 20.7 },
  { age: 48, sd3Neg: 11.2, sd2Neg: 12.7, sd1Neg: 14.4, median: 16.3, sd1Pos: 18.6, sd2Pos: 21.2, sd3Pos: 24.2 },
  { age: 60, sd3Neg: 12.4, sd2Neg: 14.1, sd1Neg: 16.0, median: 18.3, sd1Pos: 21.0, sd2Pos: 24.2, sd3Pos: 27.9 },
];

const BBU_GIRLS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 2.0,  sd2Neg: 2.4,  sd1Neg: 2.8,  median: 3.2,  sd1Pos: 3.7,  sd2Pos: 4.2,  sd3Pos: 4.8 },
  { age: 1,  sd3Neg: 2.7,  sd2Neg: 3.2,  sd1Neg: 3.6,  median: 4.2,  sd1Pos: 4.8,  sd2Pos: 5.5,  sd3Pos: 6.2 },
  { age: 2,  sd3Neg: 3.4,  sd2Neg: 3.9,  sd1Neg: 4.5,  median: 5.1,  sd1Pos: 5.8,  sd2Pos: 6.6,  sd3Pos: 7.5 },
  { age: 3,  sd3Neg: 4.0,  sd2Neg: 4.5,  sd1Neg: 5.2,  median: 5.8,  sd1Pos: 6.6,  sd2Pos: 7.5,  sd3Pos: 8.5 },
  { age: 4,  sd3Neg: 4.4,  sd2Neg: 5.0,  sd1Neg: 5.7,  median: 6.4,  sd1Pos: 7.3,  sd2Pos: 8.2,  sd3Pos: 9.3 },
  { age: 5,  sd3Neg: 4.8,  sd2Neg: 5.4,  sd1Neg: 6.1,  median: 6.9,  sd1Pos: 7.8,  sd2Pos: 8.8,  sd3Pos: 10.0 },
  { age: 6,  sd3Neg: 5.1,  sd2Neg: 5.7,  sd1Neg: 6.5,  median: 7.3,  sd1Pos: 8.2,  sd2Pos: 9.3,  sd3Pos: 10.6 },
  { age: 9,  sd3Neg: 5.8,  sd2Neg: 6.5,  sd1Neg: 7.3,  median: 8.2,  sd1Pos: 9.3,  sd2Pos: 10.5, sd3Pos: 11.9 },
  { age: 12, sd3Neg: 6.3,  sd2Neg: 7.0,  sd1Neg: 7.9,  median: 8.9,  sd1Pos: 10.1, sd2Pos: 11.5, sd3Pos: 13.1 },
  { age: 18, sd3Neg: 7.2,  sd2Neg: 8.1,  sd1Neg: 9.1,  median: 10.2, sd1Pos: 11.6, sd2Pos: 13.2, sd3Pos: 15.1 },
  { age: 24, sd3Neg: 8.1,  sd2Neg: 9.0,  sd1Neg: 10.2, median: 11.5, sd1Pos: 13.0, sd2Pos: 14.8, sd3Pos: 17.0 },
  { age: 36, sd3Neg: 9.6,  sd2Neg: 10.8, sd1Neg: 12.2, median: 13.9, sd1Pos: 15.8, sd2Pos: 18.1, sd3Pos: 20.9 },
  { age: 48, sd3Neg: 10.9, sd2Neg: 12.3, sd1Neg: 14.0, median: 16.1, sd1Pos: 18.5, sd2Pos: 21.5, sd3Pos: 25.2 },
  { age: 60, sd3Neg: 12.1, sd2Neg: 13.7, sd1Neg: 15.8, median: 18.2, sd1Pos: 21.2, sd2Pos: 24.9, sd3Pos: 29.5 },
];

// 2. PB/TB/U (Panjang/Tinggi Badan menurut Umur, 0 - 60 Bulan, satuan cm)
const PBU_BOYS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 44.2, sd2Neg: 46.1, sd1Neg: 48.0,  median: 49.9,  sd1Pos: 51.8,  sd2Pos: 53.7,  sd3Pos: 55.6 },
  { age: 1,  sd3Neg: 48.9, sd2Neg: 50.8, sd1Neg: 52.8,  median: 54.7,  sd1Pos: 56.7,  sd2Pos: 58.6,  sd3Pos: 60.6 },
  { age: 2,  sd3Neg: 52.4, sd2Neg: 54.4, sd1Neg: 56.4,  median: 58.4,  sd1Pos: 60.4,  sd2Pos: 62.4,  sd3Pos: 64.4 },
  { age: 3,  sd3Neg: 55.3, sd2Neg: 57.3, sd1Neg: 59.4,  median: 61.4,  sd1Pos: 63.5,  sd2Pos: 65.5,  sd3Pos: 67.6 },
  { age: 4,  sd3Neg: 57.6, sd2Neg: 59.7, sd1Neg: 61.8,  median: 63.9,  sd1Pos: 66.0,  sd2Pos: 68.0,  sd3Pos: 70.1 },
  { age: 5,  sd3Neg: 59.6, sd2Neg: 61.7, sd1Neg: 63.8,  median: 65.9,  sd1Pos: 68.0,  sd2Pos: 70.1,  sd3Pos: 72.2 },
  { age: 6,  sd3Neg: 61.2, sd2Neg: 63.3, sd1Neg: 65.5,  median: 67.6,  sd1Pos: 69.8,  sd2Pos: 71.9,  sd3Pos: 74.0 },
  { age: 9,  sd3Neg: 65.2, sd2Neg: 67.5, sd1Neg: 69.7,  median: 72.0,  sd1Pos: 74.2,  sd2Pos: 76.5,  sd3Pos: 78.7 },
  { age: 12, sd3Neg: 68.6, sd2Neg: 71.0, sd1Neg: 73.4,  median: 75.7,  sd1Pos: 78.1,  sd2Pos: 80.5,  sd3Pos: 82.9 },
  { age: 18, sd3Neg: 74.2, sd2Neg: 76.9, sd1Neg: 79.6,  median: 82.3,  sd1Pos: 85.0,  sd2Pos: 87.7,  sd3Pos: 90.4 },
  { age: 24, sd3Neg: 78.0, sd2Neg: 81.0, sd1Neg: 84.1,  median: 87.1,  sd1Pos: 90.2,  sd2Pos: 93.2,  sd3Pos: 96.3 },
  { age: 36, sd3Neg: 85.0, sd2Neg: 88.7, sd1Neg: 92.4,  median: 96.1,  sd1Pos: 99.8,  sd2Pos: 103.5, sd3Pos: 107.2 },
  { age: 48, sd3Neg: 90.7, sd2Neg: 94.9, sd1Neg: 99.1,  median: 103.3, sd1Pos: 107.5, sd2Pos: 111.7, sd3Pos: 115.9 },
  { age: 60, sd3Neg: 96.1, sd2Neg: 100.7, sd1Neg: 105.3, median: 110.0, sd1Pos: 114.6, sd2Pos: 119.2, sd3Pos: 123.9 },
];

const PBU_GIRLS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 43.6, sd2Neg: 45.4, sd1Neg: 47.3,  median: 49.1,  sd1Pos: 51.0,  sd2Pos: 52.9,  sd3Pos: 54.7 },
  { age: 1,  sd3Neg: 47.8, sd2Neg: 49.8, sd1Neg: 51.7,  median: 53.7,  sd1Pos: 55.6,  sd2Pos: 57.6,  sd3Pos: 59.5 },
  { age: 2,  sd3Neg: 51.0, sd2Neg: 53.0, sd1Neg: 55.0,  median: 57.1,  sd1Pos: 59.1,  sd2Pos: 61.1,  sd3Pos: 63.2 },
  { age: 3,  sd3Neg: 53.5, sd2Neg: 55.6, sd1Neg: 57.7,  median: 59.8,  sd1Pos: 61.9,  sd2Pos: 64.0,  sd3Pos: 66.1 },
  { age: 4,  sd3Neg: 55.6, sd2Neg: 57.8, sd1Neg: 59.9,  median: 62.1,  sd1Pos: 64.3,  sd2Pos: 66.4,  sd3Pos: 68.6 },
  { age: 5,  sd3Neg: 57.4, sd2Neg: 59.6, sd1Neg: 61.8,  median: 64.0,  sd1Pos: 66.2,  sd2Pos: 68.5,  sd3Pos: 70.7 },
  { age: 6,  sd3Neg: 58.9, sd2Neg: 61.2, sd1Neg: 63.5,  median: 65.7,  sd1Pos: 68.0,  sd2Pos: 70.3,  sd3Pos: 72.5 },
  { age: 9,  sd3Neg: 62.9, sd2Neg: 65.3, sd1Neg: 67.7,  median: 70.1,  sd1Pos: 72.6,  sd2Pos: 75.0,  sd3Pos: 77.4 },
  { age: 12, sd3Neg: 66.3, sd2Neg: 68.9, sd1Neg: 71.4,  median: 74.0,  sd1Pos: 76.6,  sd2Pos: 79.2,  sd3Pos: 81.7 },
  { age: 18, sd3Neg: 72.0, sd2Neg: 74.9, sd1Neg: 77.8,  median: 80.7,  sd1Pos: 83.6,  sd2Pos: 86.5,  sd3Pos: 89.4 },
  { age: 24, sd3Neg: 76.7, sd2Neg: 80.0, sd1Neg: 83.2,  median: 86.4,  sd1Pos: 89.6,  sd2Pos: 92.9,  sd3Pos: 96.1 },
  { age: 36, sd3Neg: 83.6, sd2Neg: 87.4, sd1Neg: 91.2,  median: 95.1,  sd1Pos: 98.9,  sd2Pos: 102.7, sd3Pos: 106.5 },
  { age: 48, sd3Neg: 89.8, sd2Neg: 94.1, sd1Neg: 98.4,  median: 102.7, sd1Pos: 107.0, sd2Pos: 111.3, sd3Pos: 115.7 },
  { age: 60, sd3Neg: 95.2, sd2Neg: 99.9, sd1Neg: 104.7, median: 109.4, sd1Pos: 114.2, sd2Pos: 118.9, sd3Pos: 123.7 },
];

// 3. IMT/U (Indeks Massa Tubuh menurut Umur, 0 - 60 Bulan, satuan kg/m²)
const IMTU_BOYS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 10.2, sd2Neg: 11.1, sd1Neg: 12.2, median: 13.4, sd1Pos: 14.8, sd2Pos: 16.3, sd3Pos: 18.1 },
  { age: 1,  sd3Neg: 11.3, sd2Neg: 12.4, sd1Neg: 13.6, median: 14.9, sd1Pos: 16.3, sd2Pos: 17.8, sd3Pos: 19.4 },
  { age: 2,  sd3Neg: 12.5, sd2Neg: 13.7, sd1Neg: 15.0, median: 16.3, sd1Pos: 17.8, sd2Pos: 19.4, sd3Pos: 21.1 },
  { age: 3,  sd3Neg: 13.1, sd2Neg: 14.3, sd1Neg: 15.5, median: 16.9, sd1Pos: 18.4, sd2Pos: 20.0, sd3Pos: 21.8 },
  { age: 4,  sd3Neg: 13.4, sd2Neg: 14.5, sd1Neg: 15.8, median: 17.2, sd1Pos: 18.7, sd2Pos: 20.3, sd3Pos: 22.1 },
  { age: 5,  sd3Neg: 13.5, sd2Neg: 14.7, sd1Neg: 15.9, median: 17.3, sd1Pos: 18.8, sd2Pos: 20.5, sd3Pos: 22.3 },
  { age: 6,  sd3Neg: 13.5, sd2Neg: 14.7, sd1Neg: 16.0, median: 17.3, sd1Pos: 18.8, sd2Pos: 20.5, sd3Pos: 22.3 },
  { age: 9,  sd3Neg: 13.4, sd2Neg: 14.5, sd1Neg: 15.8, median: 17.1, sd1Pos: 18.6, sd2Pos: 20.2, sd3Pos: 22.0 },
  { age: 12, sd3Neg: 13.2, sd2Neg: 14.2, sd1Neg: 15.4, median: 16.8, sd1Pos: 18.2, sd2Pos: 19.8, sd3Pos: 21.6 },
  { age: 18, sd3Neg: 12.6, sd2Neg: 13.7, sd1Neg: 14.8, median: 16.1, sd1Pos: 17.5, sd2Pos: 19.0, sd3Pos: 20.7 },
  { age: 24, sd3Neg: 12.4, sd2Neg: 13.4, sd1Neg: 14.5, median: 15.7, sd1Pos: 17.0, sd2Pos: 18.5, sd3Pos: 20.1 },
  { age: 36, sd3Neg: 12.1, sd2Neg: 13.1, sd1Neg: 14.3, median: 15.6, sd1Pos: 16.9, sd2Pos: 18.4, sd3Pos: 20.0 },
  { age: 48, sd3Neg: 12.0, sd2Neg: 13.0, sd1Neg: 14.1, median: 15.3, sd1Pos: 16.7, sd2Pos: 18.2, sd3Pos: 19.9 },
  { age: 60, sd3Neg: 11.8, sd2Neg: 12.9, sd1Neg: 14.0, median: 15.2, sd1Pos: 16.6, sd2Pos: 18.3, sd3Pos: 20.3 },
];

const IMTU_GIRLS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 10.1, sd2Neg: 11.1, sd1Neg: 12.2, median: 13.3, sd1Pos: 14.6, sd2Pos: 16.1, sd3Pos: 17.7 },
  { age: 1,  sd3Neg: 10.8, sd2Neg: 12.0, sd1Neg: 13.2, median: 14.6, sd1Pos: 16.0, sd2Pos: 17.5, sd3Pos: 19.1 },
  { age: 2,  sd3Neg: 11.8, sd2Neg: 13.0, sd1Neg: 14.3, median: 15.8, sd1Pos: 17.3, sd2Pos: 19.0, sd3Pos: 20.7 },
  { age: 3,  sd3Neg: 12.4, sd2Neg: 13.7, sd1Neg: 15.0, median: 16.4, sd1Pos: 18.0, sd2Pos: 19.7, sd3Pos: 21.5 },
  { age: 4,  sd3Neg: 12.7, sd2Neg: 14.0, sd1Neg: 15.3, median: 16.7, sd1Pos: 18.3, sd2Pos: 20.0, sd3Pos: 21.9 },
  { age: 5,  sd3Neg: 12.9, sd2Neg: 14.1, sd1Neg: 15.4, median: 16.9, sd1Pos: 18.5, sd2Pos: 20.2, sd3Pos: 22.1 },
  { age: 6,  sd3Neg: 12.8, sd2Neg: 14.1, sd1Neg: 15.5, median: 16.9, sd1Pos: 18.5, sd2Pos: 20.3, sd3Pos: 22.1 },
  { age: 9,  sd3Neg: 12.7, sd2Neg: 14.0, sd1Neg: 15.3, median: 16.7, sd1Pos: 18.3, sd2Pos: 20.1, sd3Pos: 21.9 },
  { age: 12, sd3Neg: 12.5, sd2Neg: 13.7, sd1Neg: 15.0, median: 16.4, sd1Pos: 17.9, sd2Pos: 19.6, sd3Pos: 21.4 },
  { age: 18, sd3Neg: 12.1, sd2Neg: 13.3, sd1Neg: 14.5, median: 15.8, sd1Pos: 17.3, sd2Pos: 18.9, sd3Pos: 20.7 },
  { age: 24, sd3Neg: 12.0, sd2Neg: 13.1, sd1Neg: 14.2, median: 15.4, sd1Pos: 16.8, sd2Pos: 18.4, sd3Pos: 20.1 },
  { age: 36, sd3Neg: 11.9, sd2Neg: 12.9, sd1Neg: 14.0, median: 15.3, sd1Pos: 16.8, sd2Pos: 18.4, sd3Pos: 20.3 },
  { age: 48, sd3Neg: 11.8, sd2Neg: 12.8, sd1Neg: 14.0, median: 15.3, sd1Pos: 16.8, sd2Pos: 18.5, sd3Pos: 20.6 },
  { age: 60, sd3Neg: 11.6, sd2Neg: 12.7, sd1Neg: 13.9, median: 15.3, sd1Pos: 16.9, sd2Pos: 18.8, sd3Pos: 21.1 },
];

// 4. BB/TB (Berat Badan menurut Panjang/Tinggi Badan, 45 - 120 cm, satuan kg)
const BBTB_BOYS: HeightZScorePoint[] = [
  { height: 45,  sd3Neg: 1.9,  sd2Neg: 2.0,  sd1Neg: 2.2,  median: 2.4,  sd1Pos: 2.7,  sd2Pos: 3.0,  sd3Pos: 3.3 },
  { height: 50,  sd3Neg: 2.6,  sd2Neg: 2.8,  sd1Neg: 3.0,  median: 3.3,  sd1Pos: 3.6,  sd2Pos: 4.0,  sd3Pos: 4.4 },
  { height: 55,  sd3Neg: 3.6,  sd2Neg: 3.8,  sd1Neg: 4.2,  median: 4.5,  sd1Pos: 5.0,  sd2Pos: 5.4,  sd3Pos: 6.0 },
  { height: 60,  sd3Neg: 4.7,  sd2Neg: 5.0,  sd1Neg: 5.5,  median: 5.9,  sd1Pos: 6.4,  sd2Pos: 7.0,  sd3Pos: 7.6 },
  { height: 65,  sd3Neg: 5.7,  sd2Neg: 6.2,  sd1Neg: 6.6,  median: 7.1,  sd1Pos: 7.7,  sd2Pos: 8.4,  sd3Pos: 9.1 },
  { height: 70,  sd3Neg: 6.6,  sd2Neg: 7.1,  sd1Neg: 7.7,  median: 8.3,  sd1Pos: 9.0,  sd2Pos: 9.7,  sd3Pos: 10.6 },
  { height: 75,  sd3Neg: 7.5,  sd2Neg: 8.1,  sd1Neg: 8.7,  median: 9.4,  sd1Pos: 10.2, sd2Pos: 11.0, sd3Pos: 12.0 },
  { height: 80,  sd3Neg: 8.4,  sd2Neg: 9.0,  sd1Neg: 9.7,  median: 10.4, sd1Pos: 11.3, sd2Pos: 12.2, sd3Pos: 13.3 },
  { height: 85,  sd3Neg: 9.2,  sd2Neg: 9.9,  sd1Neg: 10.6, median: 11.5, sd1Pos: 12.4, sd2Pos: 13.5, sd3Pos: 14.6 },
  { height: 90,  sd3Neg: 10.0, sd2Neg: 10.8, sd1Neg: 11.6, median: 12.5, sd1Pos: 13.5, sd2Pos: 14.7, sd3Pos: 16.0 },
  { height: 95,  sd3Neg: 11.0, sd2Neg: 11.8, sd1Neg: 12.8, median: 13.8, sd1Pos: 15.0, sd2Pos: 16.3, sd3Pos: 17.7 },
  { height: 100, sd3Neg: 12.1, sd2Neg: 13.1, sd1Neg: 14.1, median: 15.2, sd1Pos: 16.5, sd2Pos: 18.0, sd3Pos: 19.6 },
  { height: 105, sd3Neg: 13.4, sd2Neg: 14.4, sd1Neg: 15.6, median: 16.8, sd1Pos: 18.3, sd2Pos: 19.9, sd3Pos: 21.8 },
  { height: 110, sd3Neg: 14.8, sd2Neg: 15.9, sd1Neg: 17.2, median: 18.6, sd1Pos: 20.2, sd2Pos: 22.0, sd3Pos: 24.1 },
  { height: 115, sd3Neg: 16.3, sd2Neg: 17.6, sd1Neg: 19.0, median: 20.6, sd1Pos: 22.4, sd2Pos: 24.5, sd3Pos: 26.8 },
  { height: 120, sd3Neg: 18.0, sd2Neg: 19.4, sd1Neg: 21.0, median: 22.8, sd1Pos: 24.8, sd2Pos: 27.2, sd3Pos: 29.8 },
];

const BBTB_GIRLS: HeightZScorePoint[] = [
  { height: 45,  sd3Neg: 1.9,  sd2Neg: 2.1,  sd1Neg: 2.3,  median: 2.5,  sd1Pos: 2.7,  sd2Pos: 3.0,  sd3Pos: 3.3 },
  { height: 50,  sd3Neg: 2.6,  sd2Neg: 2.8,  sd1Neg: 3.1,  median: 3.4,  sd1Pos: 3.7,  sd2Pos: 4.0,  sd3Pos: 4.5 },
  { height: 55,  sd3Neg: 3.5,  sd2Neg: 3.8,  sd1Neg: 4.2,  median: 4.5,  sd1Pos: 5.0,  sd2Pos: 5.5,  sd3Pos: 6.1 },
  { height: 60,  sd3Neg: 4.5,  sd2Neg: 4.9,  sd1Neg: 5.4,  median: 5.9,  sd1Pos: 6.4,  sd2Pos: 7.0,  sd3Pos: 7.7 },
  { height: 65,  sd3Neg: 5.5,  sd2Neg: 5.9,  sd1Neg: 6.5,  median: 7.0,  sd1Pos: 7.7,  sd2Pos: 8.4,  sd3Pos: 9.2 },
  { height: 70,  sd3Neg: 6.4,  sd2Neg: 6.9,  sd1Neg: 7.5,  median: 8.2,  sd1Pos: 8.9,  sd2Pos: 9.7,  sd3Pos: 10.6 },
  { height: 75,  sd3Neg: 7.3,  sd2Neg: 7.9,  sd1Neg: 8.5,  median: 9.3,  sd1Pos: 10.1, sd2Pos: 11.0, sd3Pos: 12.1 },
  { height: 80,  sd3Neg: 8.1,  sd2Neg: 8.8,  sd1Neg: 9.5,  median: 10.3, sd1Pos: 11.2, sd2Pos: 12.3, sd3Pos: 13.4 },
  { height: 85,  sd3Neg: 9.0,  sd2Neg: 9.7,  sd1Neg: 10.5, median: 11.4, sd1Pos: 12.4, sd2Pos: 13.6, sd3Pos: 14.9 },
  { height: 90,  sd3Neg: 9.8,  sd2Neg: 10.6, sd1Neg: 11.5, median: 12.5, sd1Pos: 13.6, sd2Pos: 14.9, sd3Pos: 16.3 },
  { height: 95,  sd3Neg: 10.8, sd2Neg: 11.6, sd1Neg: 12.6, median: 13.7, sd1Pos: 15.0, sd2Pos: 16.4, sd3Pos: 18.0 },
  { height: 100, sd3Neg: 11.9, sd2Neg: 12.8, sd1Neg: 13.9, median: 15.2, sd1Pos: 16.6, sd2Pos: 18.1, sd3Pos: 19.9 },
  { height: 105, sd3Neg: 13.1, sd2Neg: 14.2, sd1Neg: 15.4, median: 16.8, sd1Pos: 18.4, sd2Pos: 20.1, sd3Pos: 22.1 },
  { height: 110, sd3Neg: 14.5, sd2Neg: 15.7, sd1Neg: 17.0, median: 18.6, sd1Pos: 20.4, sd2Pos: 22.4, sd3Pos: 24.6 },
  { height: 115, sd3Neg: 16.0, sd2Neg: 17.4, sd1Neg: 18.9, median: 20.6, sd1Pos: 22.6, sd2Pos: 24.9, sd3Pos: 27.5 },
  { height: 120, sd3Neg: 17.7, sd2Neg: 19.2, sd1Neg: 20.9, median: 22.8, sd1Pos: 25.1, sd2Pos: 27.7, sd3Pos: 30.6 },
];

// 5. LK/U (Lingkar Kepala menurut Umur, 0 - 60 Bulan, satuan cm, WHO Child Growth Standards)
const LKU_BOYS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 30.7, sd2Neg: 31.9, sd1Neg: 33.2, median: 34.5, sd1Pos: 35.7, sd2Pos: 37.0, sd3Pos: 38.3 },
  { age: 1,  sd3Neg: 33.6, sd2Neg: 34.9, sd1Neg: 36.1, median: 37.3, sd1Pos: 38.5, sd2Pos: 39.7, sd3Pos: 40.9 },
  { age: 2,  sd3Neg: 35.6, sd2Neg: 36.8, sd1Neg: 38.0, median: 39.1, sd1Pos: 40.3, sd2Pos: 41.5, sd3Pos: 42.6 },
  { age: 3,  sd3Neg: 37.0, sd2Neg: 38.1, sd1Neg: 39.3, median: 40.5, sd1Pos: 41.7, sd2Pos: 42.9, sd3Pos: 44.1 },
  { age: 4,  sd3Neg: 38.0, sd2Neg: 39.2, sd1Neg: 40.4, median: 41.6, sd1Pos: 42.8, sd2Pos: 44.0, sd3Pos: 45.2 },
  { age: 5,  sd3Neg: 38.9, sd2Neg: 40.1, sd1Neg: 41.3, median: 42.6, sd1Pos: 43.8, sd2Pos: 45.0, sd3Pos: 46.2 },
  { age: 6,  sd3Neg: 39.7, sd2Neg: 40.9, sd1Neg: 42.1, median: 43.3, sd1Pos: 44.6, sd2Pos: 45.8, sd3Pos: 47.0 },
  { age: 9,  sd3Neg: 41.3, sd2Neg: 42.6, sd1Neg: 43.8, median: 45.0, sd1Pos: 46.3, sd2Pos: 47.5, sd3Pos: 48.8 },
  { age: 12, sd3Neg: 42.2, sd2Neg: 43.5, sd1Neg: 44.8, median: 46.1, sd1Pos: 47.4, sd2Pos: 48.6, sd3Pos: 49.9 },
  { age: 18, sd3Neg: 43.4, sd2Neg: 44.7, sd1Neg: 46.0, median: 47.4, sd1Pos: 48.7, sd2Pos: 50.0, sd3Pos: 51.4 },
  { age: 24, sd3Neg: 44.2, sd2Neg: 45.5, sd1Neg: 46.9, median: 48.3, sd1Pos: 49.6, sd2Pos: 51.0, sd3Pos: 52.3 },
  { age: 36, sd3Neg: 45.2, sd2Neg: 46.6, sd1Neg: 48.0, median: 49.5, sd1Pos: 50.9, sd2Pos: 52.3, sd3Pos: 53.7 },
  { age: 48, sd3Neg: 45.8, sd2Neg: 47.3, sd1Neg: 48.7, median: 50.2, sd1Pos: 51.7, sd2Pos: 53.1, sd3Pos: 54.6 },
  { age: 60, sd3Neg: 46.3, sd2Neg: 47.7, sd1Neg: 49.2, median: 50.7, sd1Pos: 52.2, sd2Pos: 53.7, sd3Pos: 55.2 },
];

const LKU_GIRLS: AgeZScorePoint[] = [
  { age: 0,  sd3Neg: 30.3, sd2Neg: 31.5, sd1Neg: 32.7, median: 33.9, sd1Pos: 35.1, sd2Pos: 36.2, sd3Pos: 37.4 },
  { age: 1,  sd3Neg: 33.0, sd2Neg: 34.2, sd1Neg: 35.4, median: 36.5, sd1Pos: 37.7, sd2Pos: 38.9, sd3Pos: 40.1 },
  { age: 2,  sd3Neg: 34.6, sd2Neg: 35.8, sd1Neg: 37.0, median: 38.3, sd1Pos: 39.5, sd2Pos: 40.7, sd3Pos: 41.9 },
  { age: 3,  sd3Neg: 35.8, sd2Neg: 37.1, sd1Neg: 38.3, median: 39.5, sd1Pos: 40.8, sd2Pos: 42.0, sd3Pos: 43.3 },
  { age: 4,  sd3Neg: 36.8, sd2Neg: 38.1, sd1Neg: 39.3, median: 40.6, sd1Pos: 41.9, sd2Pos: 43.1, sd3Pos: 44.4 },
  { age: 5,  sd3Neg: 37.6, sd2Neg: 38.9, sd1Neg: 40.2, median: 41.5, sd1Pos: 42.8, sd2Pos: 44.0, sd3Pos: 45.3 },
  { age: 6,  sd3Neg: 38.3, sd2Neg: 39.6, sd1Neg: 40.9, median: 42.2, sd1Pos: 43.5, sd2Pos: 44.8, sd3Pos: 46.1 },
  { age: 9,  sd3Neg: 39.8, sd2Neg: 41.2, sd1Neg: 42.5, median: 43.8, sd1Pos: 45.2, sd2Pos: 46.5, sd3Pos: 47.8 },
  { age: 12, sd3Neg: 40.8, sd2Neg: 42.2, sd1Neg: 43.5, median: 44.9, sd1Pos: 46.3, sd2Pos: 47.6, sd3Pos: 49.0 },
  { age: 18, sd3Neg: 42.1, sd2Neg: 43.5, sd1Neg: 44.9, median: 46.2, sd1Pos: 47.6, sd2Pos: 49.0, sd3Pos: 50.4 },
  { age: 24, sd3Neg: 43.0, sd2Neg: 44.4, sd1Neg: 45.8, median: 47.2, sd1Pos: 48.6, sd2Pos: 50.0, sd3Pos: 51.4 },
  { age: 36, sd3Neg: 44.2, sd2Neg: 45.6, sd1Neg: 47.1, median: 48.5, sd1Pos: 50.0, sd2Pos: 51.4, sd3Pos: 52.9 },
  { age: 48, sd3Neg: 44.9, sd2Neg: 46.4, sd1Neg: 47.8, median: 49.3, sd1Pos: 50.8, sd2Pos: 52.2, sd3Pos: 53.7 },
  { age: 60, sd3Neg: 45.4, sd2Neg: 46.9, sd1Neg: 48.4, median: 49.9, sd1Pos: 51.4, sd2Pos: 52.9, sd3Pos: 54.4 },
];

export const WHO_ZSCORE_CURVES: Record<
  'L' | 'P',
  {
    bbu: AgeZScorePoint[];
    pbu: AgeZScorePoint[];
    imtu: AgeZScorePoint[];
    bbtb: HeightZScorePoint[];
    lku: AgeZScorePoint[];
  }
> = {
  L: { bbu: BBU_BOYS, pbu: PBU_BOYS, imtu: IMTU_BOYS, bbtb: BBTB_BOYS, lku: LKU_BOYS },
  P: { bbu: BBU_GIRLS, pbu: PBU_GIRLS, imtu: IMTU_GIRLS, bbtb: BBTB_GIRLS, lku: LKU_GIRLS },
};

// Backward-compatible export
export const WHO_STANDARDS: Record<'L' | 'P', StandardPoint[]> = {
  L: BBU_BOYS.map((b, i) => ({
    age: b.age,
    bbMin: b.sd2Neg,
    bbMax: b.sd1Pos,
    pbMin: PBU_BOYS[i].sd2Neg,
    pbMax: PBU_BOYS[i].sd2Pos,
    imtMin: IMTU_BOYS[i].sd2Neg,
    imtMax: IMTU_BOYS[i].sd1Pos,
  })),
  P: BBU_GIRLS.map((b, i) => ({
    age: b.age,
    bbMin: b.sd2Neg,
    bbMax: b.sd1Pos,
    pbMin: PBU_GIRLS[i].sd2Neg,
    pbMax: PBU_GIRLS[i].sd2Pos,
    imtMin: IMTU_GIRLS[i].sd2Neg,
    imtMax: IMTU_GIRLS[i].sd1Pos,
  })),
};

function interpolateAnchor<T extends ZScoreAnchor>(
  points: T[],
  keyVal: number,
  getKey: (p: T) => number
): ZScoreAnchor {
  const minKey = getKey(points[0]);
  const maxKey = getKey(points[points.length - 1]);
  const clamped = Math.max(minKey, Math.min(maxKey, keyVal));

  let p1 = points[0];
  let p2 = points[points.length - 1];

  for (let i = 0; i < points.length - 1; i++) {
    if (clamped >= getKey(points[i]) && clamped <= getKey(points[i + 1])) {
      p1 = points[i];
      p2 = points[i + 1];
      break;
    }
  }

  const span = getKey(p2) - getKey(p1);
  const ratio = span > 0 ? (clamped - getKey(p1)) / span : 0;
  const lerp = (a: number, b: number) => Number((a + ratio * (b - a)).toFixed(2));

  return {
    sd3Neg: lerp(p1.sd3Neg, p2.sd3Neg),
    sd2Neg: lerp(p1.sd2Neg, p2.sd2Neg),
    sd1Neg: lerp(p1.sd1Neg, p2.sd1Neg),
    median: lerp(p1.median, p2.median),
    sd1Pos: lerp(p1.sd1Pos, p2.sd1Pos),
    sd2Pos: lerp(p1.sd2Pos, p2.sd2Pos),
    sd3Pos: lerp(p1.sd3Pos, p2.sd3Pos),
  };
}

/**
 * Menghitung Z-Score aktual dengan interpolasi piecewise-linear pada 7 titik SD (-3 SD .. +3 SD).
 */
export function calculateZScore(value: number, anchor: ZScoreAnchor): number {
  const points: [number, number][] = [
    [-3, anchor.sd3Neg],
    [-2, anchor.sd2Neg],
    [-1, anchor.sd1Neg],
    [0, anchor.median],
    [1, anchor.sd1Pos],
    [2, anchor.sd2Pos],
    [3, anchor.sd3Pos],
  ];

  if (value <= points[0][1]) {
    const step = points[1][1] - points[0][1];
    const z = step > 0 ? -3 - (points[0][1] - value) / step : -3;
    return Number(Math.max(-6, z).toFixed(2));
  }

  if (value >= points[points.length - 1][1]) {
    const step = points[points.length - 1][1] - points[points.length - 2][1];
    const z = step > 0 ? 3 + (value - points[points.length - 1][1]) / step : 3;
    return Number(Math.min(6, z).toFixed(2));
  }

  for (let i = 0; i < points.length - 1; i++) {
    const [z1, v1] = points[i];
    const [z2, v2] = points[i + 1];
    if (value >= v1 && value <= v2) {
      const span = v2 - v1;
      const z = span > 0 ? z1 + ((value - v1) / span) * (z2 - z1) : z1;
      return Number(z.toFixed(2));
    }
  }

  return 0;
}

/**
 * Interpolasi threshold standar WHO/Kemenkes untuk usia desimal (0 - 60 bulan) & tinggi (45 - 120 cm).
 */
export function getInterpolatedThresholds(ageMonths: number, gender: 'L' | 'P', heightCm = 75) {
  const curves = WHO_ZSCORE_CURVES[gender];
  const bbu = interpolateAnchor(curves.bbu, ageMonths, (p) => p.age);
  const pbu = interpolateAnchor(curves.pbu, ageMonths, (p) => p.age);
  const imtu = interpolateAnchor(curves.imtu, ageMonths, (p) => p.age);
  const bbtb = interpolateAnchor(curves.bbtb, heightCm, (p) => p.height);
  const lku = interpolateAnchor(curves.lku, ageMonths, (p) => p.age);

  return {
    sdCurves: { bbu, pbu, imtu, bbtb, lku },
    thresholds: {
      bb: { min: bbu.sd2Neg, max: bbu.sd1Pos, median: bbu.median },
      pb: { min: pbu.sd2Neg, max: pbu.sd3Pos, median: pbu.median },
      imt: { min: imtu.sd2Neg, max: imtu.sd1Pos, median: imtu.median },
      bbtb: { min: bbtb.sd2Neg, max: bbtb.sd1Pos, median: bbtb.median },
      lku: { min: lku.sd2Neg, max: lku.sd2Pos, median: lku.median },
    },
  };
}

/**
 * Fungsi trapesium / segitiga untuk derajat keanggotaan fuzzy kelompok usia.
 */
function fuzzyTrapezoid(x: number, a: number, b: number, c: number, d: number): number {
  if (x <= a || x >= d) return 0;
  if (x >= b && x <= c) return 1;
  if (x > a && x < b) return (x - a) / (b - a);
  return (d - x) / (d - c);
}

/**
 * Menghitung derajat keanggotaan fuzzy usia balita (mendukung desimal).
 */
export function getAgeFuzzyMemberships(ageMonths: number): Record<AgeGroup, number> {
  const age = Math.max(0, Math.min(60, ageMonths));
  return {
    Neonatal: fuzzyTrapezoid(age, -1, 0, 0.5, 1.5),
    'Infant Awal': fuzzyTrapezoid(age, 0.5, 1.5, 5, 6.5),
    'Infant Lanjut': fuzzyTrapezoid(age, 5.5, 6.5, 11, 12.5),
    Toddler: fuzzyTrapezoid(age, 11.5, 13, 35, 37),
    Preschool: fuzzyTrapezoid(age, 35, 37, 60, 61),
  };
}

/**
 * Mengambil kelompok usia fuzzy dominan berdasarkan derajat keanggotaan tertinggi.
 */
export function getDominantAgeGroup(memberships: Record<AgeGroup, number>): AgeGroup {
  const entries = Object.entries(memberships) as [AgeGroup, number][];
  let bestGroup: AgeGroup = 'Toddler';
  let bestScore = -1;
  for (const [group, score] of entries) {
    if (score > bestScore) {
      bestScore = score;
      bestGroup = group;
    }
  }
  return bestGroup;
}

/**
 * Klasifikasi 6 Zona Standar KMS (Permenkes No. 2 Tahun 2020) untuk BB/TB & IMT/U:
 * < -3 SD: Gizi Buruk
 * -3 SD s/d < -2 SD: Gizi Kurang
 * -2 SD s/d +1 SD: Gizi Baik
 * > +1 SD s/d +2 SD: Berisiko Gizi Lebih
 * > +2 SD s/d +3 SD: Gizi Lebih
 * > +3 SD: Obesitas
 */
export function classifySixZonesByZScore(z: number): StatusGizi6Zona {
  if (z < -3) return 'Gizi Buruk';
  if (z < -2) return 'Gizi Kurang';
  if (z <= 1) return 'Gizi Baik';
  if (z <= 2) return 'Berisiko Gizi Lebih';
  if (z <= 3) return 'Gizi Lebih';
  return 'Obesitas';
}

export function getKmsZoneInfoByZScore(z: number): KmsZoneInfo {
  if (z < -3) return KMS_ZONES[0];
  if (z < -2) return KMS_ZONES[1];
  if (z <= 1) return KMS_ZONES[2];
  if (z <= 2) return KMS_ZONES[3];
  if (z <= 3) return KMS_ZONES[4];
  return KMS_ZONES[5];
}

export function classifyLevelByZScore(z: number): Level {
  if (z < -3) return 'Sangat Kurang';
  if (z < -2) return 'Kurang';
  if (z <= 1) return 'Normal';
  if (z <= 2) return 'Risiko Lebih';
  if (z <= 3) return 'Lebih';
  return 'Obesitas';
}

/**
 * Inferensi Status PB/U (Panjang/Tinggi Badan menurut Umur) - Permenkes 2/2020
 */
export function evaluatePBUByZScore(z: number): StatusPBU {
  if (z < -3) return 'Sangat Pendek';
  if (z < -2) return 'Pendek';
  if (z <= 3) return 'Normal';
  return 'Tinggi';
}

/**
 * Inferensi Status BB/U (Berat Badan menurut Umur) - Permenkes 2/2020
 */
export function evaluateBBUByZScore(z: number): StatusBBU {
  if (z < -3) return 'Berat Badan Sangat Kurang';
  if (z < -2) return 'Berat Badan Kurang';
  if (z <= 1) return 'Berat Badan Normal';
  return 'Risiko Berat Badan Lebih';
}

/**
 * Inferensi Status IMT/U (Indeks Massa Tubuh menurut Umur) - 6 Zona KMS
 */
export function evaluateIMTUByZScore(z: number): StatusIMTU {
  return classifySixZonesByZScore(z);
}

/**
 * Inferensi Status BB/TB (Berat Badan menurut Tinggi Badan) - 6 Zona KMS
 */
export function evaluateBBTBByZScore(z: number): StatusBBTB {
  return classifySixZonesByZScore(z);
}

/**
 * Inferensi Status LK/U (Lingkar Kepala menurut Umur) - Buku KIA 2024
 * < -2 SD: Mikrosefali | -2 SD s.d. +2 SD: Normal | > +2 SD: Makrosefali
 */
export function evaluateLKUByZScore(z: number): StatusLKU {
  if (z < -2) return 'Mikrosefali';
  if (z <= 2) return 'Normal';
  return 'Makrosefali';
}

/**
 * Kenaikan Berat Badan Minimal (KBM) dalam gram berdasarkan usia bulan (KMS Kemenkes RI / Buku KIA 2024).
 */
export function getKbmGrams(ageMonths: number): number {
  const m = Math.round(ageMonths);
  if (m <= 1) return 800;
  if (m === 2) return 900;
  if (m === 3) return 800;
  if (m === 4) return 600;
  if (m === 5) return 500;
  if (m <= 7) return 400;
  if (m <= 11) return 300;
  return 200;
}

export interface KiaReferenceRow {
  ageMonth: number;
  boysBb: string;
  boysPb: string;
  girlsBb: string;
  girlsPb: string;
}

/**
 * Tabel Referensi Cepat BB & PB Ideal Laki-laki vs Perempuan (0–24 Bulan)
 * Mengacu rentang normal (-2 SD s/d +1 SD untuk BB, -2 SD s/d +2 SD untuk PB) sesuai Buku KIA 2024.
 */
export const KIA_REFERENCE_0_24_MONTHS: KiaReferenceRow[] = [0, 1, 2, 3, 4, 5, 6, 9, 12, 18, 24].map(
  (m) => {
    const bbL = interpolateAnchor(BBU_BOYS, m, (p) => p.age);
    const pbL = interpolateAnchor(PBU_BOYS, m, (p) => p.age);
    const bbP = interpolateAnchor(BBU_GIRLS, m, (p) => p.age);
    const pbP = interpolateAnchor(PBU_GIRLS, m, (p) => p.age);
    return {
      ageMonth: m,
      boysBb: `${bbL.sd2Neg.toFixed(1)} – ${bbL.sd1Pos.toFixed(1)} kg`,
      boysPb: `${pbL.sd2Neg.toFixed(1)} – ${pbL.sd2Pos.toFixed(1)} cm`,
      girlsBb: `${bbP.sd2Neg.toFixed(1)} – ${bbP.sd1Pos.toFixed(1)} kg`,
      girlsPb: `${pbP.sd2Neg.toFixed(1)} – ${pbP.sd2Pos.toFixed(1)} cm`,
    };
  }
);

/**
 * Fungsi Utama: Evaluasi Pertumbuhan Balita Menggunakan Z-Score & Logika Fuzzy
 * Mendukung input umur desimal (0 - 60 bulan) & tinggi badan (45 - 120 cm).
 */
export function analyzeGrowthFuzzy(params: FuzzyGrowthParams): GrowthFuzzyResult {
  const { ageMonths, gender, weightKg, heightCm, headCircumferenceCm } = params;

  // 1. Hitung IMT
  const validHeight = heightCm > 0 ? heightCm : 50;
  const heightM = validHeight / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(2));

  // 2. Interpolasi kurva Z-Score standar WHO/Kemenkes berdasarkan jenis kelamin
  const { sdCurves, thresholds } = getInterpolatedThresholds(ageMonths, gender, validHeight);

  // 3. Hitung Z-Score masing-masing indikator
  const zBbu = calculateZScore(weightKg, sdCurves.bbu);
  const zPbu = calculateZScore(validHeight, sdCurves.pbu);
  const zImtu = calculateZScore(bmi, sdCurves.imtu);
  const zBbtb = calculateZScore(weightKg, sdCurves.bbtb);
  const zLku =
    headCircumferenceCm && headCircumferenceCm > 0
      ? calculateZScore(headCircumferenceCm, sdCurves.lku)
      : null;

  // 4. Evaluasi Derajat Keanggotaan Usia
  const ageMemberships = getAgeFuzzyMemberships(ageMonths);
  const dominantAgeGroup = getDominantAgeGroup(ageMemberships);

  // 5. Klasifikasi Status Gizi Permenkes No. 2 Tahun 2020 & 6 Zona KMS
  const bbuResult = evaluateBBUByZScore(zBbu);
  const pbuResult = evaluatePBUByZScore(zPbu);
  const imtuResult = evaluateIMTUByZScore(zImtu);
  const bbtbResult = evaluateBBTBByZScore(zBbtb);
  const lkuResult = zLku !== null ? evaluateLKUByZScore(zLku) : null;

  return {
    imt: bmi,
    dominantAgeGroup,
    ageMemberships,
    zScores: {
      bbu: zBbu,
      pbu: zPbu,
      imtu: zImtu,
      bbtb: zBbtb,
      lku: zLku,
    },
    sdCurves,
    thresholds,
    inputClassification: {
      panjangBadan: classifyLevelByZScore(zPbu),
      beratBadan: classifyLevelByZScore(zBbu),
      imt: classifyLevelByZScore(zImtu),
      bbtb: classifyLevelByZScore(zBbtb),
      lingkarKepala: zLku !== null ? classifyLevelByZScore(zLku) : null,
    },
    statusGizi: {
      pbu: pbuResult,
      bbu: bbuResult,
      imtu: imtuResult,
      bbtb: bbtbResult,
      lku: lkuResult,
    },
  };
}
