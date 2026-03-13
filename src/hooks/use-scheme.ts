"use client";

import { createContext, useContext } from "react";
import type { SchemeContext } from "@/types";

export const SchemeCtx = createContext<SchemeContext | null>(null);

export function useScheme(): SchemeContext {
  const ctx = useContext(SchemeCtx);
  if (!ctx) throw new Error("useScheme must be used within SchemeProvider");
  return ctx;
}
