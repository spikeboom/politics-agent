import { useState, useEffect, useCallback } from "react";
import type { PathOption } from "@/domain/types";

interface PathOptionsProps {
  options: PathOption[];
  onSelect: (option: PathOption) => void;
  disabled?: boolean;
  displayCount?: number;
}

const typeIcons: Record<string, string> = {
  aprofundar: "📊",
  mudar_perspectiva: "🔄",
  chamar_personagem: "👤",
  explicacao: "📚",
  resumo: "📝",
  simular_impacto: "🎯",
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function PathOptions({ options, onSelect, disabled, displayCount = 4 }: PathOptionsProps) {
  const [displayedOptions, setDisplayedOptions] = useState<PathOption[]>([]);

  const reshuffle = useCallback(() => {
    const shuffled = shuffleArray(options);
    setDisplayedOptions(shuffled.slice(0, displayCount));
  }, [options, displayCount]);

  // Sortear quando as opções mudarem
  useEffect(() => {
    if (options.length > 0) {
      reshuffle();
    }
  }, [options, reshuffle]);

  if (options.length === 0) return null;

  const hasMoreOptions = options.length > displayCount;

  return (
    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">
          🎲 Caminhos sorteados:
        </h3>
        {hasMoreOptions && (
          <button
            onClick={reshuffle}
            disabled={disabled}
            className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 disabled:opacity-50"
            title={`Sortear outros (${options.length - displayCount} mais disponíveis)`}
          >
            <span>🔄</span>
            <span>Sortear outros</span>
          </button>
        )}
      </div>
      <div className="grid gap-2">
        {displayedOptions.map((option) => (
          <button
            key={option.id}
            onClick={() => onSelect(option)}
            disabled={disabled}
            className="text-left p-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <span>{typeIcons[option.type] || "➡️"}</span>
              <span className="font-medium text-gray-900">{option.label}</span>
            </div>
            <p className="text-sm text-gray-600 mt-1 ml-6">
              {option.description}
            </p>
          </button>
        ))}
      </div>
      {hasMoreOptions && (
        <p className="text-xs text-gray-400 mt-2 text-center">
          {options.length} caminhos no total • clique em "Sortear outros" para ver mais
        </p>
      )}
    </div>
  );
}
