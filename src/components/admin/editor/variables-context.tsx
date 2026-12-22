"use client";

import { createContext, useContext } from "react";
import type { VariableInfo } from "@/lib/types";

export interface EditorVariables {
  triggerName: string;
  /** Variables this trigger offers; null while loading. */
  available: VariableInfo[] | null;
}

export const VariablesContext = createContext<EditorVariables>({ triggerName: "", available: null });

export function useEditorVariables() {
  return useContext(VariablesContext);
}

export function unknownVariables(used: string[], available: VariableInfo[] | null): string[] {
  if (!available) return [];
  const keys = new Set(available.map((v) => v.key));
  return used.filter((name) => !keys.has(name));
}

export function sampleMap(available: VariableInfo[] | null): Record<string, string> {
  return Object.fromEntries((available ?? []).map((v) => [v.key, v.sample]));
}
