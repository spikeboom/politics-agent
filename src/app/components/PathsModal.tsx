"use client";

import type { PathOption } from "@/domain/types";

interface PathsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pathOptions: PathOption[];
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

const typeLabels: Record<string, string> = {
  aprofundar: "Aprofundar",
  mudar_perspectiva: "Mudar Perspectiva",
  chamar_personagem: "Chamar Personagem",
  explicacao: "Explicação",
  resumo: "Resumo",
  simular_impacto: "Simular Impacto",
};

export function PathsModal({
  isOpen,
  onClose,
  pathOptions,
  onSelect,
  disabled,
}: PathsModalProps) {
  if (!isOpen) return null;

  // Agrupar paths por tipo
  const pathsByType = pathOptions.reduce((acc, path) => {
    if (!acc[path.type]) {
      acc[path.type] = [];
    }
    acc[path.type].push(path);
    return acc;
  }, {} as Record<string, PathOption[]>);

  const handleSelect = (option: PathOption) => {
    onSelect(option);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-indigo-50 to-purple-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Todos os Caminhos</h2>
            <p className="text-sm text-gray-500 mt-1">
              {pathOptions.length} caminhos disponíveis neste turno
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {Object.entries(pathsByType).map(([type, paths]) => (
            <div key={type}>
              <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <span>{typeIcons[type] || "➡️"}</span>
                <span>{typeLabels[type] || type}</span>
                <span className="text-xs text-gray-400">({paths.length})</span>
              </h3>
              <div className="grid gap-2">
                {paths.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleSelect(option)}
                    disabled={disabled}
                    className="text-left p-3 rounded-lg border border-gray-200 bg-gray-50 hover:bg-white hover:border-indigo-300 hover:shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="font-medium text-gray-900">{option.label}</div>
                    <p className="text-sm text-gray-600 mt-1">
                      {option.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ))}

          {pathOptions.length === 0 && (
            <p className="text-gray-500 text-center py-8">
              Nenhum caminho disponível.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4">
          <button
            onClick={onClose}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
