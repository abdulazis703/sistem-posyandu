/**
 * Sistem Inferensi Fuzzy Status Gizi Balita (0 - 60 Bulan)
 * Sesuai Standar Antropometri Anak Kemenkes RI / WHO (Permenkes No. 2 Tahun 2020)
 */

export type AgeGroup = 'Neonatal' | 'Infant Awal' | 'Infant Lanjut' | 'Toddler' | 'Preschool';
export type Level = 'Kurang' | 'Normal' | 'Lebih';

export type StatusPBU = 'Stunting' | 'Normal' | 'Tinggi';
export type StatusBBU = 'Risiko Berat Badan Kurang' | 'Berat Badan Normal' | 'Berat Badan Lebih';
export type StatusIMTU = 'Risiko Wasting' | 'Gizi Baik' | 'Gizi Lebih';

export interface FuzzyGrowthParams {
  ageMonths: number; // Mendukung desimal, misal: 2.5
  gender: 'L' | 'P';
  weightKg: number;
  heightCm: number;
}

export interface FuzzyThresholdRange {
  min: number;
  max: number;
}

export interface GrowthFuzzyResult {
  imt: number;
  dominantAgeGroup: AgeGroup;
  ageMemberships: Record<AgeGroup, number>;
  thresholds: {
    bb: FuzzyThresholdRange;
    pb: FuzzyThresholdRange;
    imt: FuzzyThresholdRange;
  };
  inputClassification: {
    panjangBadan: Level; // Kurang | Normal | Lebih
    beratBadan: Level;   // Kurang | Normal | Lebih
    imt: Level;          // Kurang | Normal | Lebih
  };
  statusGizi: {
    pbu: StatusPBU;   // Stunting | Normal | Tinggi
    bbu: StatusBBU;   // Risiko Berat Badan Kurang | Berat Badan Normal | Berat Badan Lebih
    imtu: StatusIMTU; // Risiko Wasting | Gizi Baik | Gizi Lebih
  };
}

export interface StandardPoint {
  age: number;
  // Berat Badan (rentang batas normal bawah - atas)
  bbMin: number;
  bbMax: number;
  // Panjang/Tinggi Badan (rentang batas normal bawah - atas)
  pbMin: number;
  pbMax: number;
  // IMT (rentang batas normal bawah - atas)
  imtMin: number;
  imtMax: number;
}

// Standar WHO Pertumbuhan Laki-laki (0 - 60 Bulan)
const standardsBoys: StandardPoint[] = [
  { age: 0,  bbMin: 2.5, bbMax: 3.9, pbMin: 46.1, pbMax: 53.7, imtMin: 12.2, imtMax: 16.3 },
  { age: 1,  bbMin: 3.4, bbMax: 5.1, pbMin: 50.8, pbMax: 58.6, imtMin: 13.4, imtMax: 17.8 },
  { age: 2,  bbMin: 4.3, bbMax: 6.3, pbMin: 54.4, pbMax: 62.4, imtMin: 14.1, imtMax: 18.5 },
  { age: 3,  bbMin: 5.0, bbMax: 7.2, pbMin: 57.3, pbMax: 65.5, imtMin: 14.3, imtMax: 18.8 },
  { age: 4,  bbMin: 5.6, bbMax: 7.8, pbMin: 59.7, pbMax: 68.0, imtMin: 14.4, imtMax: 18.9 },
  { age: 5,  bbMin: 6.0, bbMax: 8.4, pbMin: 61.7, pbMax: 70.1, imtMin: 14.5, imtMax: 18.9 },
  { age: 6,  bbMin: 6.4, bbMax: 8.8, pbMin: 63.6, pbMax: 71.9, imtMin: 14.5, imtMax: 18.9 },
  { age: 9,  bbMin: 7.1, bbMax: 9.9, pbMin: 67.5, pbMax: 76.5, imtMin: 14.4, imtMax: 18.6 },
  { age: 12, bbMin: 7.7, bbMax: 10.8, pbMin: 71.0, pbMax: 80.5, imtMin: 14.1, imtMax: 18.3 },
  { age: 18, bbMin: 8.8, bbMax: 12.2, pbMin: 76.9, pbMax: 87.1, imtMin: 13.7, imtMax: 17.6 },
  { age: 24, bbMin: 9.7, bbMax: 13.6, pbMin: 81.0, pbMax: 92.9, imtMin: 13.4, imtMax: 17.1 },
  { age: 36, bbMin: 11.3, bbMax: 16.2, pbMin: 88.7, pbMax: 103.5, imtMin: 13.1, imtMax: 16.7 },
  { age: 48, bbMin: 12.7, bbMax: 18.6, pbMin: 94.9, pbMax: 111.7, imtMin: 12.9, imtMax: 16.6 },
  { age: 60, bbMin: 14.1, bbMax: 21.0, pbMin: 100.7, pbMax: 119.2, imtMin: 12.8, imtMax: 16.6 },
];

// Standar WHO Pertumbuhan Perempuan (0 - 60 Bulan)
const standardsGirls: StandardPoint[] = [
  { age: 0,  bbMin: 2.4, bbMax: 3.7, pbMin: 45.4, pbMax: 52.9, imtMin: 12.0, imtMax: 16.2 },
  { age: 1,  bbMin: 3.2, bbMax: 4.8, pbMin: 49.8, pbMax: 57.6, imtMin: 13.0, imtMax: 17.4 },
  { age: 2,  bbMin: 3.9, bbMax: 5.8, pbMin: 53.0, pbMax: 61.1, imtMin: 13.6, imtMax: 18.1 },
  { age: 3,  bbMin: 4.5, bbMax: 6.6, pbMin: 55.6, pbMax: 64.0, imtMin: 13.8, imtMax: 18.5 },
  { age: 4,  bbMin: 5.0, bbMax: 7.3, pbMin: 57.8, pbMax: 66.4, imtMin: 14.0, imtMax: 18.6 },
  { age: 5,  bbMin: 5.4, bbMax: 7.8, pbMin: 59.6, pbMax: 68.5, imtMin: 14.1, imtMax: 18.7 },
  { age: 6,  bbMin: 5.7, bbMax: 8.2, pbMin: 61.2, pbMax: 70.3, imtMin: 14.1, imtMax: 18.7 },
  { age: 9,  bbMin: 6.5, bbMax: 9.3, pbMin: 65.3, pbMax: 75.0, imtMin: 14.0, imtMax: 18.4 },
  { age: 12, bbMin: 7.0, bbMax: 10.1, pbMin: 68.9, pbMax: 79.2, imtMin: 13.7, imtMax: 18.0 },
  { age: 18, bbMin: 8.1, bbMax: 11.5, pbMin: 74.9, pbMax: 85.4, imtMin: 13.2, imtMax: 17.3 },
  { age: 24, bbMin: 9.0, bbMax: 12.8, pbMin: 80.0, pbMax: 92.0, imtMin: 13.0, imtMax: 16.8 },
  { age: 36, bbMin: 10.8, bbMax: 15.6, pbMin: 87.4, pbMax: 102.7, imtMin: 12.7, imtMax: 16.5 },
  { age: 48, bbMin: 12.3, bbMax: 18.2, pbMin: 94.1, pbMax: 111.3, imtMin: 12.6, imtMax: 16.5 },
  { age: 60, bbMin: 13.7, bbMax: 20.9, pbMin: 99.9, pbMax: 118.9, imtMin: 12.5, imtMax: 16.7 },
];

export const WHO_STANDARDS: Record<'L' | 'P', StandardPoint[]> = {
  L: standardsBoys,
  P: standardsGirls,
};

/**
 * Interpolasi linier threshold batas normal WHO/Kemenkes untuk usia desimal (0 - 60 bulan).
 */
export function getInterpolatedThresholds(ageMonths: number, gender: 'L' | 'P') {
  const standards = gender === 'P' ? standardsGirls : standardsBoys;
  const clampedAge = Math.max(0, Math.min(60, ageMonths));

  // Cari 2 titik pembatas umur
  let p1 = standards[0];
  let p2 = standards[standards.length - 1];

  for (let i = 0; i < standards.length - 1; i++) {
    if (clampedAge >= standards[i].age && clampedAge <= standards[i + 1].age) {
      p1 = standards[i];
      p2 = standards[i + 1];
      break;
    }
  }

  const span = p2.age - p1.age;
  const ratio = span > 0 ? (clampedAge - p1.age) / span : 0;

  const interpolate = (val1: number, val2: number) =>
    Number((val1 + ratio * (val2 - val1)).toFixed(2));

  return {
    bb: {
      min: interpolate(p1.bbMin, p2.bbMin),
      max: interpolate(p1.bbMax, p2.bbMax),
    },
    pb: {
      min: interpolate(p1.pbMin, p2.pbMin),
      max: interpolate(p1.pbMax, p2.pbMax),
    },
    imt: {
      min: interpolate(p1.imtMin, p2.imtMin),
      max: interpolate(p1.imtMax, p2.imtMax),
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
    'Neonatal': fuzzyTrapezoid(age, -1, 0, 0.5, 1.5),
    'Infant Awal': fuzzyTrapezoid(age, 0.5, 1.5, 5, 6.5),
    'Infant Lanjut': fuzzyTrapezoid(age, 5.5, 6.5, 11, 12.5),
    'Toddler': fuzzyTrapezoid(age, 11.5, 13, 35, 37),
    'Preschool': fuzzyTrapezoid(age, 35, 37, 60, 61),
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
 * Inferensi Status PB/U (Panjang Badan menurut Umur)
 */
export function evaluatePBU(
  _memberships: Record<AgeGroup, number>,
  pbStatus: Level
): StatusPBU {
  if (pbStatus === 'Kurang') return 'Stunting';
  if (pbStatus === 'Lebih') return 'Tinggi';
  return 'Normal';
}

/**
 * Inferensi Status BB/U (Berat Badan menurut Umur)
 */
export function evaluateBBU(
  _memberships: Record<AgeGroup, number>,
  bbStatus: Level
): StatusBBU {
  if (bbStatus === 'Kurang') return 'Risiko Berat Badan Kurang';
  if (bbStatus === 'Lebih') return 'Berat Badan Lebih';
  return 'Berat Badan Normal';
}

/**
 * Inferensi Status IMT/U (Indeks Massa Tubuh menurut Umur)
 */
export function evaluateIMTU(
  _memberships: Record<AgeGroup, number>,
  imtStatus: Level
): StatusIMTU {
  if (imtStatus === 'Kurang') return 'Risiko Wasting';
  if (imtStatus === 'Lebih') return 'Gizi Lebih';
  return 'Gizi Baik';
}

/**
 * Fungsi Utama: Evaluasi Pertumbuhan Balita Menggunakan Logika Fuzzy
 * Mendukung input umur desimal (0 - 60 bulan, misal: 2.5).
 */
export function analyzeGrowthFuzzy(params: FuzzyGrowthParams): GrowthFuzzyResult {
  const { ageMonths, gender, weightKg, heightCm } = params;

  // 1. Hitung IMT
  const validHeight = heightCm > 0 ? heightCm : 50;
  const heightM = validHeight / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(2));

  // 2. Interpolasi threshold standar WHO/Kemenkes untuk usia desimal
  const thresholds = getInterpolatedThresholds(ageMonths, gender);

  // 3. Klasifikasi Input (Crisp / Fuzzification)
  const bbStatus: Level =
    weightKg < thresholds.bb.min ? 'Kurang' : weightKg > thresholds.bb.max ? 'Lebih' : 'Normal';

  const pbStatus: Level =
    heightCm < thresholds.pb.min ? 'Kurang' : heightCm > thresholds.pb.max ? 'Lebih' : 'Normal';

  const imtStatus: Level =
    bmi < thresholds.imt.min ? 'Kurang' : bmi > thresholds.imt.max ? 'Lebih' : 'Normal';

  // 4. Evaluasi Derajat Keanggotaan Usia
  const ageMemberships = getAgeFuzzyMemberships(ageMonths);
  const dominantAgeGroup = getDominantAgeGroup(ageMemberships);

  // 5. Inferensi Rule & Defuzzifikasi
  const bbuResult = evaluateBBU(ageMemberships, bbStatus);
  const pbuResult = evaluatePBU(ageMemberships, pbStatus);
  const imtuResult = evaluateIMTU(ageMemberships, imtStatus);

  return {
    imt: bmi,
    dominantAgeGroup,
    ageMemberships,
    thresholds,
    inputClassification: {
      panjangBadan: pbStatus,
      beratBadan: bbStatus,
      imt: imtStatus,
    },
    statusGizi: {
      pbu: pbuResult,   // 'Stunting' | 'Normal' | 'Tinggi'
      bbu: bbuResult,   // 'Risiko Berat Badan Kurang' | 'Berat Badan Normal' | 'Berat Badan Lebih'
      imtu: imtuResult, // 'Risiko Wasting' | 'Gizi Baik' | 'Gizi Lebih'
    },
  };
}