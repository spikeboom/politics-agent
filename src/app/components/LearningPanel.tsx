import type { DebateNode, Utterance } from "@/domain/types";

interface LearningPanelProps {
  node: DebateNode;
  utterances: Utterance[];
  turnCount: number;
}

const depthLabels: Record<string, { label: string; color: string }> = {
  basico: { label: "Basico", color: "bg-green-100 text-green-800" },
  intermediario: { label: "Intermediario", color: "bg-yellow-100 text-yellow-800" },
  avancado: { label: "Avancado", color: "bg-red-100 text-red-800" },
};

export function LearningPanel({ node, utterances, turnCount }: LearningPanelProps) {
  // Extrair todas as keywords unicas das falas
  const allKeywords = [...new Set(utterances.flatMap((u) => u.keywords))];
  const depth = depthLabels[node.depthLevel] || depthLabels.basico;

  return (
    <div className="bg-white rounded-lg shadow p-4 space-y-4">
      {/* Objetivo Pedagogico */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <span className="text-lg">🎯</span>
          Objetivo de Aprendizagem
        </h3>
        <p className="text-sm text-gray-600 mt-1">{node.pedagogicObjective}</p>
      </div>

      {/* Nivel de Profundidade */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <span className="text-lg">📊</span>
          Nivel
        </h3>
        <div className="flex items-center gap-2 mt-1">
          <span className={`text-xs px-2 py-1 rounded-full ${depth.color}`}>
            {depth.label}
          </span>
          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                node.depthLevel === "basico"
                  ? "w-1/3 bg-green-500"
                  : node.depthLevel === "intermediario"
                  ? "w-2/3 bg-yellow-500"
                  : "w-full bg-red-500"
              }`}
            />
          </div>
        </div>
      </div>

      {/* Disputa Central */}
      {node.centralDispute && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <span className="text-lg">⚡</span>
            Tensao Central
          </h3>
          <p className="text-sm text-gray-600 mt-1 italic">
            &quot;{node.centralDispute}&quot;
          </p>
        </div>
      )}

      {/* Conceitos-Chave */}
      {allKeywords.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <span className="text-lg">💡</span>
            Conceitos Discutidos
          </h3>
          <div className="flex flex-wrap gap-1 mt-2">
            {allKeywords.slice(0, 10).map((keyword) => (
              <span
                key={keyword}
                className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full"
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Estatisticas */}
      <div className="pt-2 border-t border-gray-100">
        <div className="flex justify-between text-xs text-gray-500">
          <span>Turnos: {turnCount}</span>
          <span>Personagens: {node.activeCharacterIds.length}</span>
        </div>
      </div>
    </div>
  );
}
