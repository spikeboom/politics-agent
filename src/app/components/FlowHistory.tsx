"use client";

import type { HistoryNode } from "@/domain/types";

interface FlowHistoryProps {
  treeNodes: Array<{ node: HistoryNode; depth: number }>;
  currentNodeId: string | null;
  pathToRoot: string[];
  onNavigate: (nodeId: string) => void;
}

const depthColors: Record<string, string> = {
  basico: "bg-green-500",
  intermediario: "bg-yellow-500",
  avancado: "bg-red-500",
};

export function FlowHistory({
  treeNodes,
  currentNodeId,
  pathToRoot,
  onNavigate,
}: FlowHistoryProps) {
  if (treeNodes.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center justify-between">
        <span>Histórico do Debate</span>
        <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full">
          {treeNodes.length} turnos
        </span>
      </h3>

      <div className="relative">
        <div className="space-y-1">
          {treeNodes.map(({ node, depth }) => {
            const isCurrent = node.id === currentNodeId;
            const isOnPath = pathToRoot.includes(node.id);
            const hasBranches = node.children.length > 1;
            const isBranch = !!node.branchLabel;

            return (
              <div
                key={node.id}
                style={{ paddingLeft: `${depth * 16 + 8}px` }}
                className="relative"
              >
                {/* Linha conectora vertical */}
                {depth > 0 && (
                  <div
                    className={`absolute left-0 top-0 bottom-0 border-l-2 ${
                      isOnPath ? "border-blue-400" : "border-gray-200"
                    }`}
                    style={{ left: `${(depth - 1) * 16 + 16}px` }}
                  />
                )}

                {/* Linha conectora horizontal */}
                {depth > 0 && (
                  <div
                    className={`absolute top-3 h-0.5 w-3 ${
                      isOnPath ? "bg-blue-400" : "bg-gray-200"
                    }`}
                    style={{ left: `${(depth - 1) * 16 + 16}px` }}
                  />
                )}

                <button
                  onClick={() => onNavigate(node.id)}
                  className={`w-full text-left rounded-lg transition-all ${
                    isCurrent
                      ? "bg-blue-100 ring-2 ring-blue-400"
                      : isOnPath
                      ? "bg-blue-50 hover:bg-blue-100"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-start gap-2 p-2">
                    {/* Indicador do nó */}
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 ${
                        isCurrent
                          ? "border-blue-500 bg-blue-500"
                          : isOnPath
                          ? "border-blue-400 bg-blue-200"
                          : "border-gray-300 bg-white"
                      } ${depthColors[node.debateNode.depthLevel] ? "" : ""}`}
                    >
                      {hasBranches && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            isCurrent ? "text-blue-900" : "text-gray-900"
                          }`}
                        >
                          Turno {node.turnNumber}
                        </span>

                        {isBranch && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">
                            {node.branchLabel}
                          </span>
                        )}

                        {isCurrent && (
                          <span className="text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded">
                            atual
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-600 truncate mt-0.5">
                        {node.debateNode.focus || node.debateNode.topic}
                      </p>

                      {node.chosenPath && (
                        <p className="text-xs text-blue-600 mt-0.5">
                          → {node.chosenPath}
                        </p>
                      )}
                    </div>

                    {/* Indicador de profundidade */}
                    <div
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        depthColors[node.debateNode.depthLevel]
                      }`}
                      title={node.debateNode.depthLevel}
                    />
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legenda */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>básico</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-yellow-500" />
            <span>inter.</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span>avançado</span>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2 text-center">
          Clique para voltar a um turno
        </p>
      </div>
    </div>
  );
}
