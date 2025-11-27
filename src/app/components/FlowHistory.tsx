"use client";

import { useState } from "react";
import type { TurnHistoryItem } from "@/domain/types";
import { characters } from "@/domain";

interface FlowHistoryProps {
  history: TurnHistoryItem[];
  currentTurn: number;
}

const depthColors: Record<string, string> = {
  basico: "bg-green-500",
  intermediario: "bg-yellow-500",
  avancado: "bg-red-500",
};

export function FlowHistory({ history, currentTurn }: FlowHistoryProps) {
  const [expandedTurn, setExpandedTurn] = useState<number | null>(null);

  if (history.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
        <span>Historico do Debate</span>
        <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full">
          {history.length} turnos
        </span>
      </h3>

      <div className="relative">
        {/* Linha vertical conectora */}
        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gray-200" />

        <div className="space-y-3">
          {history.map((item, idx) => {
            const isExpanded = expandedTurn === item.turnNumber;
            const isLast = idx === history.length - 1;

            return (
              <div key={item.turnNumber} className="relative pl-8">
                {/* Indicador do no */}
                <div
                  className={`absolute left-1 w-5 h-5 rounded-full border-2 border-white shadow ${
                    depthColors[item.node.depthLevel]
                  } ${isLast ? "ring-2 ring-blue-400" : ""}`}
                />

                <button
                  onClick={() =>
                    setExpandedTurn(isExpanded ? null : item.turnNumber)
                  }
                  className="w-full text-left"
                >
                  <div
                    className={`p-2 rounded-lg transition-colors ${
                      isExpanded ? "bg-blue-50" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">
                        Turno {item.turnNumber}
                      </span>
                      <span className="text-xs text-gray-500">
                        {item.node.sceneMode}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5 truncate">
                      {item.node.focus}
                    </p>
                  </div>
                </button>

                {/* Detalhes expandidos */}
                {isExpanded && (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm">
                    <p className="text-gray-700 mb-2">
                      <span className="font-medium">Voce perguntou:</span>{" "}
                      {item.userMessage}
                    </p>

                    <div className="space-y-1">
                      <span className="text-xs font-medium text-gray-500">
                        Participantes:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {item.utterances.map((u) => {
                          const char = characters.find(
                            (c) => c.id === u.characterId
                          );
                          return (
                            <span
                              key={u.characterId}
                              className="text-xs bg-white px-2 py-0.5 rounded border"
                            >
                              {char?.name}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {item.chosenPath && (
                      <p className="text-xs text-blue-600 mt-2">
                        Caminho: {item.chosenPath}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
