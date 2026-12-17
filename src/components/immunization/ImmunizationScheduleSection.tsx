"use client";

import React, { useMemo, useState } from "react";

export interface ImmunizationItem {
  id: string;
  ageLabel: string;
  phase: "bayi" | "baduta";
  phaseLabel: string;
  vaccines: string[];
  diseases: string[];
  highlightNote?: string;
}

export const IMMUNIZATION_SCHEDULE_DATA: ImmunizationItem[] = [
  {
    id: "0-24-jam",
    ageLabel: "0–24 Jam",
    phase: "bayi",
    phaseLabel: "Bayi Baru Lahir",
    vaccines: ["HB0"],
    diseases: ["Hepatitis B", "Kanker Hati"],
  },
  {
    id: "1-bulan",
    ageLabel: "1 Bulan",
    phase: "bayi",
    phaseLabel: "Bayi",
    vaccines: ["BCG", "OPV 1"],
    diseases: ["Tuberkulosis", "Polio"],
  },
  {
    id: "2-bulan",
    ageLabel: "2 Bulan",
    phase: "bayi",
    phaseLabel: "Bayi",
    vaccines: ["DPT-HB-HIB 1", "OPV 2", "PCV 1", "RV 1*"],
    diseases: [
      "Difteri",
      "Pertusis",
      "Tetanus",
      "Hepatitis B dan Kanker Hati",
      "Polio",
      "Meningitis (Radang Selaput Otak)",
      "Pneumonia (Radang Paru)",
      "Diare",
    ],
  },
  {
    id: "3-bulan",
    ageLabel: "3 Bulan",
    phase: "bayi",
    phaseLabel: "Bayi",
    vaccines: ["DPT-HB-HIB 2", "OPV 3", "PCV 2", "RV 2*"],
    diseases: [
      "Difteri",
      "Pertusis",
      "Tetanus",
      "Hepatitis B dan Kanker Hati",
      "Polio",
      "Meningitis (Radang Selaput Otak)",
      "Pneumonia (Radang Paru)",
      "Diare",
    ],
  },
  {
    id: "4-bulan",
    ageLabel: "4 Bulan",
    phase: "bayi",
    phaseLabel: "Bayi",
    vaccines: ["DPT-HB-HIB 3", "OPV 4", "IPV 1", "RV 3*"],
    diseases: [
      "Difteri",
      "Pertusis",
      "Tetanus",
      "Hepatitis B dan Kanker Hati",
      "Polio",
      "Meningitis (Radang Selaput Otak)",
      "Pneumonia (Radang Paru)",
      "Diare",
    ],
  },
  {
    id: "9-bulan",
    ageLabel: "9 Bulan",
    phase: "bayi",
    phaseLabel: "Bayi",
    vaccines: ["Campak Rubela 1", "IPV 2***"],
    diseases: ["Campak", "Rubela", "Polio"],
  },
  {
    id: "10-bulan",
    ageLabel: "10 Bulan",
    phase: "bayi",
    phaseLabel: "Bayi",
    vaccines: ["JE**"],
    diseases: ["Japanese Encephalitis (hanya untuk daerah endemis)"],
    highlightNote: "Khusus daerah endemis",
  },
  {
    id: "12-bulan",
    ageLabel: "12 Bulan",
    phase: "baduta",
    phaseLabel: "Baduta",
    vaccines: ["PCV 3"],
    diseases: ["Pneumonia"],
  },
  {
    id: "18-bulan",
    ageLabel: "18 Bulan",
    phase: "baduta",
    phaseLabel: "Baduta",
    vaccines: ["DPT-HB-HIB 4", "Campak Rubela 2"],
    diseases: [
      "Difteri",
      "Pertusis",
      "Tetanus",
      "Hepatitis B dan Kanker Hati",
      "Meningitis (Radang Selaput Otak)",
      "Pneumonia (Radang Paru)",
      "Campak",
      "Rubela",
    ],
  },
];

interface ImmunizationScheduleSectionProps {
  compactHeader?: boolean;
}

export function ImmunizationScheduleSection({
  compactHeader = false,
}: ImmunizationScheduleSectionProps) {
  const [phaseFilter, setPhaseFilter] = useState<"all" | "bayi" | "baduta">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>(["0-24-jam", "1-bulan", "2-bulan"]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return IMMUNIZATION_SCHEDULE_DATA.filter((item) => {
      if (phaseFilter !== "all" && item.phase !== phaseFilter) return false;
      if (!q) return true;
      return (
        item.ageLabel.toLowerCase().includes(q) ||
        item.vaccines.some((v) => v.toLowerCase().includes(q)) ||
        item.diseases.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [phaseFilter, searchQuery]);

  const toggleAccordion = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allExpanded =
    filteredItems.length > 0 && filteredItems.every((item) => openIds.includes(item.id));

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredItems.map((item) => item.id));
    }
  };

  return (
    <section className="space-y-6">
      {/* Header Banner (Clean White Hero Card seperti Dasbor) */}
      {!compactHeader && (
        <header className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden relative grid grid-cols-1 lg:grid-cols-12">
          {/* Kolom Kiri (7 cols): Badge, Judul, Deskripsi & Statistik */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-4 relative z-10">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-medium w-fit">
                <span className="material-symbols-outlined text-[15px] text-emerald-600">vaccines</span>
                <span>Program Imunisasi Rutin Lengkap Kemenkes RI</span>
              </span>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Jadwal Imunisasi Dasar Bayi dan Baduta
              </h1>
              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-xl">
                Panduan usia pemberian imunisasi dasar (0–11 bulan) dan lanjutan baduta (12–18 bulan) beserta penyakit yang dapat dicegah untuk orang tua dan petugas Posyandu.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-heading font-extrabold text-sm border border-emerald-200/60">
                  9
                </span>
                <div className="leading-tight">
                  <span className="text-xs font-bold text-slate-900 block">Tahap Usia</span>
                  <span className="text-[11px] text-slate-500">Jadwal Rutin</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm flex items-center gap-2.5">
                <span className="px-2 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-heading font-extrabold text-xs border border-emerald-200/60">
                  0–18 Bln
                </span>
                <div className="leading-tight">
                  <span className="text-xs font-bold text-slate-900 block">Bayi &amp; Baduta</span>
                  <span className="text-[11px] text-slate-500">Usia Sasaran</span>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan (5 cols): Foto Full-Bleed dengan Fade Halus ke Putih */}
          <div className="lg:col-span-5 relative min-h-[210px] sm:min-h-[240px] lg:min-h-full bg-slate-50">
            <img
              src="/foto/imunisasi-balita.jpg"
              alt="Imunisasi Dasar Bayi dan Baduta di Posyandu"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            {/* Gradient fade putih ke transparan di tepi kiri (desktop) & tepi atas (mobile) */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-white via-white/80 to-transparent pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="lg:hidden absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white to-transparent pointer-events-none"
            />
          </div>
        </header>
      )}

      {/* Filter Bar & Search */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "all" as const, label: "Semua Usia (9)" },
            { key: "bayi" as const, label: "Bayi (0–10 Bulan)" },
            { key: "baduta" as const, label: "Baduta (12–18 Bulan)" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setPhaseFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                phaseFilter === tab.key
                  ? "bg-[#15803d] text-white shadow-xs"
                  : "bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-emerald-50 hover:text-emerald-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari vaksin atau penyakit..."
              className="w-full h-10 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleAll}
            className="md:hidden px-3 h-10 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            {allExpanded ? "Tutup Semua" : "Buka Semua"}
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/80 space-y-2">
          <span className="material-symbols-outlined text-4xl text-slate-400">vaccines</span>
          <p className="text-sm font-bold text-slate-800">
            Jadwal imunisasi tidak ditemukan
          </p>
          <p className="text-xs text-slate-500">
            Coba kata kunci lain seperti Polio, PCV, Campak, atau DPT-HB-HIB.
          </p>
        </div>
      ) : (
        <>
          {/* MOBILE VIEW: Timeline Accordion Cards */}
          <div className="md:hidden space-y-3">
            {filteredItems.map((item, idx) => {
              const isOpen = openIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleAccordion(item.id)}
                    aria-expanded={isOpen}
                    className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 font-heading font-extrabold text-xs flex items-center justify-center shrink-0 border border-emerald-200">
                        {idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-heading text-sm font-bold text-slate-900">
                            Usia {item.ageLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              item.phase === "bayi"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-sky-50 text-sky-800 border-sky-200"
                            }`}
                          >
                            {item.phaseLabel}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-700 font-semibold mt-0.5 truncate">
                          {item.vaccines.join(", ")}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`material-symbols-outlined text-[20px] text-slate-400 transition-transform duration-200 shrink-0 ${
                        isOpen ? "rotate-180 text-emerald-700" : ""
                      }`}
                    >
                      expand_more
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3 bg-slate-50/50">
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                          Jenis Imunisasi
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.vaccines.map((v) => (
                            <span
                              key={v}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-2xs"
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                          Mencegah Penyakit
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.diseases.map((d) => (
                            <span
                              key={d}
                              className="px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-medium"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* DESKTOP VIEW: Structured Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-emerald-50/80 border-b border-emerald-100 text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                    <th className="py-3.5 px-5 w-44">Usia Pemberian</th>
                    <th className="py-3.5 px-5 w-72">Jenis Imunisasi</th>
                    <th className="py-3.5 px-5">Penyakit yang Dapat Dicegah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredItems.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="hover:bg-emerald-50/30 transition-colors align-top"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-start gap-3">
                          <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-heading font-extrabold text-xs flex items-center justify-center shrink-0 border border-emerald-200">
                            {idx + 1}
                          </span>
                          <div>
                            <span className="font-heading font-bold text-slate-900 block">
                              {item.ageLabel}
                            </span>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                item.phase === "bayi"
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : "bg-sky-50 text-sky-800 border-sky-200"
                              }`}
                            >
                              {item.phaseLabel}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex flex-wrap gap-1.5">
                          {item.vaccines.map((v) => (
                            <span
                              key={v}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-2xs"
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                        {item.highlightNote && (
                          <span className="inline-block mt-1.5 text-[11px] font-medium text-amber-700">
                            {item.highlightNote}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex flex-wrap gap-1.5">
                          {item.diseases.map((d) => (
                            <span
                              key={d}
                              className="px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-medium"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Catatan Kaki & Sumber Edukasi */}
      <div className="bg-amber-50/70 rounded-2xl p-4 sm:p-5 border border-amber-200/80 space-y-2.5 text-xs text-slate-700">
        <div className="flex items-center gap-2 font-heading font-bold text-amber-900">
          <span className="material-symbols-outlined text-[18px] text-amber-700">info</span>
          <span>Catatan Penting Jadwal Imunisasi</span>
        </div>
        <ul className="space-y-1.5 pl-1 leading-relaxed">
          <li>
            <strong>* RV (Rotavirus):</strong> Harus dilengkapi sebelum usia 8 bulan (di wilayah introduksi).
          </li>
          <li>
            <strong>** JE (Japanese Encephalitis):</strong> Hanya diberikan untuk daerah endemis.
          </li>
          <li>
            <strong>*** IPV 2:</strong> Diberikan bersamaan dengan Campak Rubela 1 pada usia 9 bulan.
          </li>
        </ul>
        <div className="pt-2 border-t border-amber-200/60 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            Sumber edukasi tambahan: <strong className="text-emerald-800">kaderpintar.com</strong> (Bagian Pengukuran &amp; Pencatatan oleh Tenaga Kesehatan)
          </span>
          <span className="text-slate-500">Acuan: Kemenkes RI</span>
        </div>
      </div>
    </section>
  );
}
