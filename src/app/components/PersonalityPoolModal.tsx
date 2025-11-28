"use client";

import { useState, useMemo } from "react";
import type { PoliticalPersonality } from "@/domain/personalities";

interface PersonalityPoolModalProps {
  isOpen: boolean;
  onClose: () => void;
  pool: PoliticalPersonality[];
}

function getToneColor(tone: string): string {
  const colors: Record<string, string> = {
    moderado: "bg-green-100 text-green-800",
    inflamado: "bg-red-100 text-red-800",
    tecnico: "bg-blue-100 text-blue-800",
    popular: "bg-yellow-100 text-yellow-800",
  };
  return colors[tone] || "bg-gray-100 text-gray-800";
}

function PersonalityCard({
  personality,
  isExpanded,
  onToggle,
}: {
  personality: PoliticalPersonality;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`border rounded-lg overflow-hidden transition-all ${
        personality.isClassic ? "border-blue-200" : "border-purple-200"
      }`}
    >
      <button
        onClick={onToggle}
        className={`w-full p-3 text-left transition-colors ${
          personality.isClassic
            ? "bg-blue-50 hover:bg-blue-100"
            : "bg-purple-50 hover:bg-purple-100"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                isExpanded ? "rotate-90" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
            <span className="font-medium text-gray-900">{personality.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded ${getToneColor(personality.defaultTone)}`}>
              {personality.defaultTone}
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded ${
                personality.isClassic
                  ? "bg-blue-200 text-blue-800"
                  : "bg-purple-200 text-purple-800"
              }`}
            >
              {personality.isClassic ? "Classico" : "Maluco"}
            </span>
          </div>
        </div>
      </button>

      {isExpanded && (
        <div className="p-4 bg-white border-t space-y-3">
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
              Descricao
            </h4>
            <p className="text-sm text-gray-700">{personality.description}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
              Crenca Central
            </h4>
            <p className="text-sm text-gray-700 italic">"{personality.coreBelief}"</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
              Palavras-chave
            </h4>
            <div className="flex flex-wrap gap-1">
              {personality.keywords.map((kw, i) => (
                <span
                  key={i}
                  className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PersonalityPoolModal({ isOpen, onClose, pool }: PersonalityPoolModalProps) {
  const [filter, setFilter] = useState<"all" | "classic" | "crazy">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { classics, crazies, filtered } = useMemo(() => {
    const classics = pool.filter((p) => p.isClassic);
    const crazies = pool.filter((p) => !p.isClassic);

    let filtered = pool;
    if (filter === "classic") filtered = classics;
    if (filter === "crazy") filtered = crazies;

    return { classics, crazies, filtered };
  }, [pool, filter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Pool de Personalidades</h2>
            <p className="text-sm text-gray-600 mt-1">
              {pool.length} personalidades na memoria ({classics.length} classicas, {crazies.length} malucas)
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex border-b bg-gray-50">
          <button
            onClick={() => setFilter("all")}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              filter === "all"
                ? "text-gray-900 border-b-2 border-gray-900 bg-white"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Todas ({pool.length})
          </button>
          <button
            onClick={() => setFilter("classic")}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              filter === "classic"
                ? "text-blue-600 border-b-2 border-blue-600 bg-white"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Classicas ({classics.length})
          </button>
          <button
            onClick={() => setFilter("crazy")}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              filter === "crazy"
                ? "text-purple-600 border-b-2 border-purple-600 bg-white"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Malucas ({crazies.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {pool.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">🎭</div>
              <p>Nenhuma personalidade no pool ainda.</p>
              <p className="text-sm mt-2">Inicie um debate para gerar personalidades.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((personality) => (
                <PersonalityCard
                  key={personality.id}
                  personality={personality}
                  isExpanded={expandedId === personality.id}
                  onToggle={() =>
                    setExpandedId(expandedId === personality.id ? null : personality.id)
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50">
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
