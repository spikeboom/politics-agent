import type { HistoryTree } from "@/domain/types";

const STORAGE_KEY = "politics-debate-history";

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
