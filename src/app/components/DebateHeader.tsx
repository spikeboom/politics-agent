import type { DebateNode } from "@/domain/types";

interface DebateHeaderProps {
  node: DebateNode;
  turnCount: number;
}

const depthLabels: Record<string, string> = {
  basico: "Basico",
  intermediario: "Intermediario",
  avancado: "Avancado",
};

const modeLabels: Record<string, string> = {
  confronto: "Confronto",
  sintese: "Sintese",
  explicacao: "Explicacao",
  exemplos_praticos: "Exemplos Praticos",
};

export function DebateHeader({ node, turnCount }: DebateHeaderProps) {
  return (
    <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-lg mb-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold">{node.topic}</h1>
          <p className="text-blue-100 mt-1">{node.focus}</p>
        </div>
        <div className="text-right">
          <span className="text-sm text-blue-200">Turno {turnCount}</span>
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        <span className="text-xs bg-white/20 px-2 py-1 rounded">
          {depthLabels[node.depthLevel] || node.depthLevel}
        </span>
        <span className="text-xs bg-white/20 px-2 py-1 rounded">
          {modeLabels[node.sceneMode] || node.sceneMode}
        </span>
      </div>

      {node.centralDispute && (
        <p className="text-sm text-blue-100 mt-2 italic">
          Disputa: {node.centralDispute}
        </p>
      )}
    </div>
  );
}
