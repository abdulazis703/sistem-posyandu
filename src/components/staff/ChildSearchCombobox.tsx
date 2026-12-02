"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Child } from "@/lib/mockData";

interface ChildSearchComboboxProps {
  childrenList: Child[];
  selectedChildId: string;
  onSelect: (childId: string) => void;
  loading?: boolean;
  disabled?: boolean;
}

export function ChildSearchCombobox({
  childrenList,
  selectedChildId,
  onSelect,
  loading = false,
  disabled = false,
}: ChildSearchComboboxProps) {
  const selectedChild = useMemo(
    () => childrenList.find((c) => c.id === selectedChildId) || null,
    [childrenList, selectedChildId]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isFiltering, setIsFiltering] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Sinkronkan teks input saat pilihan berubah dari luar (mis. inisialisasi awal)
  useEffect(() => {
    if (!isOpen) {
      setQuery(selectedChild ? selectedChild.name : "");
      setIsFiltering(false);
    }
  }, [selectedChild, isOpen]);

  // Tutup dropdown saat klik di luar komponen
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsFiltering(false);
        setQuery(selectedChild ? selectedChild.name : "");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [selectedChild]);

  const filteredChildren = useMemo(() => {
    if (!isFiltering) return childrenList;
    const q = query.trim().toLowerCase();
    if (!q) return childrenList;

    return childrenList.filter((c) => {
      const nameMatch = c.name.toLowerCase().includes(q);
      const nikMatch = (c.nik || "").toLowerCase().includes(q);
      const parentMatch = [
        c.parentName,
        c.motherName,
        c.fatherName,
        c.guardianName,
      ]
        .filter(Boolean)
        .some((p) => p!.toLowerCase().includes(q));

      return nameMatch || nikMatch || parentMatch;
    });
  }, [childrenList, query, isFiltering]);

  // Pastikan indeks highlight selalu valid & terlihat
  useEffect(() => {
    if (!isOpen) return;
    if (filteredChildren.length === 0) {
      setHighlightedIndex(-1);
      return;
    }
    const selectedIdx = filteredChildren.findIndex((c) => c.id === selectedChildId);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
  }, [isOpen, filteredChildren.length, selectedChildId]);

  useEffect(() => {
    if (isOpen && highlightedIndex >= 0) {
      optionRefs.current[highlightedIndex]?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [isOpen, highlightedIndex]);

  const handleSelectChild = (child: Child) => {
    onSelect(child.id);
    setQuery(child.name);
    setIsFiltering(false);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect("");
    setQuery("");
    setIsFiltering(true);
    setIsOpen(true);
    setHighlightedIndex(0);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || loading) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (filteredChildren.length > 0) {
        setHighlightedIndex((prev) =>
          prev < filteredChildren.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (filteredChildren.length > 0) {
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredChildren.length - 1
        );
      }
    } else if (e.key === "Enter") {
      if (isOpen) {
        e.preventDefault();
        const target =
          highlightedIndex >= 0
            ? filteredChildren[highlightedIndex]
            : filteredChildren[0];
        if (target) {
          handleSelectChild(target);
        }
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setIsFiltering(false);
      setQuery(selectedChild ? selectedChild.name : "");
      inputRef.current?.blur();
    }
  };

  const placeholderText = loading
    ? "Memuat daftar balita..."
    : childrenList.length === 0
    ? "Belum ada data balita terdaftar"
    : "Ketik nama balita, nama wali, atau NIK...";

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <span className="material-symbols-outlined absolute left-3.5 text-slate-400 text-[20px] pointer-events-none">
          search
        </span>

        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls="balita-combobox-list"
          value={query}
          disabled={disabled || loading || childrenList.length === 0}
          placeholder={placeholderText}
          onFocus={() => {
            if (!disabled && !loading && childrenList.length > 0) {
              setIsOpen(true);
            }
          }}
          onClick={() => {
            if (!disabled && !loading && childrenList.length > 0) {
              setIsOpen(true);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsFiltering(true);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full h-11 pl-10 pr-16 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all disabled:opacity-60"
        />

        <div className="absolute right-2.5 flex items-center gap-1">
          {(query.length > 0 || selectedChildId !== "") && !disabled && !loading && (
            <button
              type="button"
              onClick={handleClear}
              title="Hapus pilihan & cari balita lain"
              aria-label="Hapus pilihan balita"
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || loading || childrenList.length === 0}
            onClick={() => {
              setIsOpen((prev) => !prev);
              if (!isOpen) inputRef.current?.focus();
            }}
            aria-label="Buka daftar balita"
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-emerald-700 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isOpen ? "expand_less" : "expand_more"}
            </span>
          </button>
        </div>
      </div>

      {/* Dropdown Autocomplete List */}
      {isOpen && !loading && (
        <div
          id="balita-combobox-list"
          role="listbox"
          className="absolute z-30 mt-1.5 w-full bg-white rounded-xl border border-slate-200/90 shadow-lg overflow-hidden"
        >
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 p-1.5 space-y-0.5">
            {filteredChildren.length === 0 ? (
              <div className="py-6 px-4 text-center text-xs text-slate-500">
                Data balita tidak ditemukan
              </div>
            ) : (
              filteredChildren.map((child, idx) => {
                const isSelected = child.id === selectedChildId;
                const isHighlighted = idx === highlightedIndex;
                const waliName = child.motherName || child.parentName || "-";

                return (
                  <button
                    key={child.id}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelectChild(child)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isHighlighted
                        ? "bg-emerald-50 text-emerald-950"
                        : isSelected
                        ? "bg-slate-50 text-slate-900"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {child.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 text-[11px] font-semibold">
                          {child.ageMonths} Bulan
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate">Wali: <strong className="font-medium text-slate-700">{waliName}</strong></span>
                        <span className="text-slate-300">•</span>
                        <span className="truncate">{child.posyandu}</span>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="material-symbols-outlined text-[18px] text-emerald-600 shrink-0">
                        check_circle
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
