import type { HistoryTree } from "@/domain/types";
import type { PoliticalPersonality } from "@/domain/personalities";

const STORAGE_KEY = "politics-debate-history";
const PERSONALITY_POOL_KEY = "politics-personality-pool";

export function saveHistoryTree(tree: HistoryTree): void {
  if (typeof window === "undefined") return;

  try {
    const serialized = JSON.stringify(tree);
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (error) {
    console.error("Erro ao salvar histórico:", error);
  }
}

export function loadHistoryTree(): HistoryTree | null {
  if (typeof window === "undefined") return null;

  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) return null;

    const tree = JSON.parse(serialized) as HistoryTree;

    // Converter timestamps de string para Date
    Object.values(tree.nodes).forEach((node) => {
      node.timestamp = new Date(node.timestamp);
    });

    return tree;
  } catch (error) {
    console.error("Erro ao carregar histórico:", error);
    return null;
  }
}

export function clearHistoryTree(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

// =============================================================================
// PERSONALITY POOL STORAGE
// =============================================================================

export function savePersonalityPool(pool: PoliticalPersonality[]): void {
  if (typeof window === "undefined") return;

  try {
    const serialized = JSON.stringify(pool);
    localStorage.setItem(PERSONALITY_POOL_KEY, serialized);
  } catch (error) {
    console.error("Erro ao salvar pool de personalidades:", error);
  }
}

export function loadPersonalityPool(): PoliticalPersonality[] | null {
  if (typeof window === "undefined") return null;

  try {
    const serialized = localStorage.getItem(PERSONALITY_POOL_KEY);
    if (!serialized) return null;

    return JSON.parse(serialized) as PoliticalPersonality[];
  } catch (error) {
    console.error("Erro ao carregar pool de personalidades:", error);
    return null;
  }
}

export function clearPersonalityPool(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(PERSONALITY_POOL_KEY);
}
