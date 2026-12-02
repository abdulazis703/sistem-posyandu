"use client";

import React from "react";
import { Child, ExamRecord } from "@/lib/mockData";
import { FuzzyGrowthChart } from "./FuzzyGrowthChart";

interface ImtGrowthChartProps {
  child: Child;
  exams?: ExamRecord[];
  role: "parent" | "staff";
  className?: string;
}

export function ImtGrowthChart({ child, exams, role, className = "" }: ImtGrowthChartProps) {
  return (
    <FuzzyGrowthChart
      child={child}
      exams={exams}
      metric="imt"
      role={role}
      className={className}
    />
  );
}
