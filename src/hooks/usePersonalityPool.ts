"use client";

import { useState, useCallback, useEffect } from "react";
import type { PoliticalPersonality } from "@/domain/personalities";
import {
  savePersonalityPool,
  loadPersonalityPool,
  clearPersonalityPool,
} from "@/lib/storage";

interface PersonalityPoolState {
  pool: PoliticalPersonality[];
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
}

interface PersonalityPoolResponse {
  success: boolean;
  pool: PoliticalPersonality[];
  error?: string;
}

export function usePersonalityPool() {
  const [state, setState] = useState<PersonalityPoolState>({
    pool: [],
    isLoading: false,
    isLoaded: false,
    error: null,
  });

  // Carregar do localStorage na inicialização
  useEffect(() => {
    const saved = loadPersonalityPool();
    if (saved && saved.length > 0) {
      setState({
        pool: saved,
        isLoading: false,
        isLoaded: true,
        error: null,
      });
    } else {
      setState((prev) => ({ ...prev, isLoaded: true }));
    }
  }, []);

  // Gerar novo pool via API
  const generatePool = useCallback(async (): Promise<boolean> => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await fetch("/api/personalities/generate", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Falha ao gerar personalidades");
      }

      const data: PersonalityPoolResponse = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Erro desconhecido");
      }

      // Salvar no localStorage
      savePersonalityPool(data.pool);

      setState({
        pool: data.pool,
        isLoading: false,
        isLoaded: true,
        error: null,
      });

      return true;
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }));
      return false;
    }
  }, []);

  // Limpar pool (para nova sessão)
  const resetPool = useCallback(() => {
    clearPersonalityPool();
    setState({
      pool: [],
      isLoading: false,
      isLoaded: true,
      error: null,
    });
  }, []);

  // Verificar se tem pool válido
  const hasPool = state.pool.length > 0;

  // Obter personalidades clássicas
  const getClassicPersonalities = useCallback((): PoliticalPersonality[] => {
    return state.pool.filter((p) => p.isClassic);
  }, [state.pool]);

  // Obter personalidades malucas
  const getCrazyPersonalities = useCallback((): PoliticalPersonality[] => {
    return state.pool.filter((p) => !p.isClassic);
  }, [state.pool]);

  return {
    pool: state.pool,
    isLoading: state.isLoading,
    isLoaded: state.isLoaded,
    error: state.error,
    hasPool,
    generatePool,
    resetPool,
    getClassicPersonalities,
    getCrazyPersonalities,
  };
}
