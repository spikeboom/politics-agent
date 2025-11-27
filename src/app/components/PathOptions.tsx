import type { PathOption } from "@/domain/types";

interface PathOptionsProps {
  options: PathOption[];
  onSelect: (option: PathOption) => void;
  disabled?: boolean;
}

const typeIcons: Record<string, string> = {
  aprofundar: "📊",
  mudar_perspectiva: "🔄",
  chamar_personagem: "👤",
  explicacao: "📚",
  resumo: "📝",
  simular_impacto: "🎯",
};

export function PathOptions({ options, onSelect, disabled }: PathOptionsProps) {
  if (options.length === 0) return null;

  return (
    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Caminhos disponiveis:
      </h3>
      <div className="grid gap-2">
        {options.map((option) => (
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
    </div>
  );
}
