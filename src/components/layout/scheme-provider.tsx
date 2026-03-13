"use client";

import { SchemeCtx } from "@/hooks/use-scheme";
import type { SchemeContext } from "@/types";

export function SchemeProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: SchemeContext;
}) {
  return <SchemeCtx.Provider value={value}>{children}</SchemeCtx.Provider>;
}
