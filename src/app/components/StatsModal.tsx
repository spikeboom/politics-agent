"use client";

import { useMemo } from "react";
import type { LLMCall, Character, Utterance } from "@/domain/types";

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  debugCalls: LLMCall[];
  characters: Character[];
  turnCount: number;
  utterances: Utterance[];
}

function StatCard({
  label,
  value,
  subvalue,
  color = "blue",
}: {
  label: string;
  value: string | number;
  subvalue?: string;
  color?: "blue" | "green" | "purple" | "orange" | "red";
}) {
  const colors = {
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    green: "bg-green-50 border-green-200 text-green-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
    orange: "bg-orange-50 border-orange-200 text-orange-800",
    red: "bg-red-50 border-red-200 text-red-800",
  };

  return (
    <div className={`rounded-lg border p-4 ${colors[color]}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm font-medium">{label}</div>
      {subvalue && <div className="text-xs opacity-75 mt-1">{subvalue}</div>}
    </div>
  );
}

export function StatsModal({
  isOpen,
  onClose,
  debugCalls,
  characters,
  turnCount,
  utterances,
}: StatsModalProps) {
  const stats = useMemo(() => {
    // Contagem de chamadas por tipo
    const directorSetupCalls = debugCalls.filter((c) => c.agent === "director-setup").length;
    const directorCalls = debugCalls.filter((c) => c.agent === "director").length;
    const characterCalls = debugCalls.filter((c) => c.agent === "character").length;
    const personalityCalls = debugCalls.filter((c) => c.agent === "personality-generator").length;

    // Tempo total
    const totalDuration = debugCalls.reduce((acc, c) => acc + (c.durationMs || 0), 0);
    const avgDuration = debugCalls.length > 0 ? totalDuration / debugCalls.length : 0;

    // Contagem de personagens por tipo
    const classicChars = characters.filter((c) => c.isClassic).length;
    const crazyChars = characters.filter((c) => !c.isClassic).length;

    // Espectros mais comuns
    const spectrumCount: Record<string, number> = {};
    characters.forEach((c) => {
      spectrumCount[c.spectrum] = (spectrumCount[c.spectrum] || 0) + 1;
    });
    const topSpectrums = Object.entries(spectrumCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Personagens mais ativos (por falas)
    const charUtterances: Record<string, number> = {};
    utterances.forEach((u) => {
      charUtterances[u.characterId] = (charUtterances[u.characterId] || 0) + 1;
    });
    const mostActiveChars = Object.entries(charUtterances)
      .map(([id, count]) => {
        const char = characters.find((c) => c.id === id);
        return { name: char?.name || id, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Keywords mais usadas
    const keywordCount: Record<string, number> = {};
    utterances.forEach((u) => {
      u.keywords.forEach((kw) => {
        keywordCount[kw] = (keywordCount[kw] || 0) + 1;
      });
    });
    const topKeywords = Object.entries(keywordCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return {
      totalCalls: debugCalls.length,
      directorSetupCalls,
      directorCalls,
      characterCalls,
      personalityCalls,
      totalDuration,
      avgDuration,
      turnCount,
      totalCharacters: characters.length,
      classicChars,
      crazyChars,
      totalUtterances: utterances.length,
      topSpectrums,
      mostActiveChars,
      topKeywords,
    };
  }, [debugCalls, characters, turnCount, utterances]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-green-50 to-blue-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Estatisticas do Debate</h2>
            <p className="text-sm text-gray-600 mt-1">
              Metricas e analises da sessao atual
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
          {/* Overview */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Visao Geral</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard
                label="Turnos"
                value={stats.turnCount}
                color="blue"
              />
              <StatCard
                label="Falas"
                value={stats.totalUtterances}
                color="green"
              />
              <StatCard
                label="Personagens"
                value={stats.totalCharacters}
                subvalue={`${stats.classicChars} classicos, ${stats.crazyChars} malucos`}
                color="purple"
              />
              <StatCard
                label="Chamadas LLM"
                value={stats.totalCalls}
                subvalue={`${(stats.totalDuration / 1000).toFixed(1)}s total`}
                color="orange"
              />
            </div>
          </div>

          {/* LLM Breakdown */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Chamadas por Agente</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                <div className="text-lg font-bold text-purple-800">{stats.directorSetupCalls}</div>
                <div className="text-xs text-purple-600">Director Setup</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="text-lg font-bold text-blue-800">{stats.directorCalls}</div>
                <div className="text-xs text-blue-600">Director Turnos</div>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="text-lg font-bold text-green-800">{stats.characterCalls}</div>
                <div className="text-xs text-green-600">Personagens</div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <div className="text-lg font-bold text-orange-800">{stats.personalityCalls}</div>
                <div className="text-xs text-orange-600">Gerador Pool</div>
              </div>
            </div>
            {stats.avgDuration > 0 && (
              <p className="text-xs text-gray-500 mt-2">
                Tempo medio por chamada: {(stats.avgDuration / 1000).toFixed(2)}s
              </p>
            )}
          </div>

          {/* Most Active Characters */}
          {stats.mostActiveChars.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Personagens Mais Ativos</h3>
              <div className="space-y-2">
                {stats.mostActiveChars.map((char, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-600 w-6">{idx + 1}.</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-green-400 to-green-600 h-full rounded-full flex items-center px-3"
                        style={{
                          width: `${(char.count / stats.mostActiveChars[0].count) * 100}%`,
                        }}
                      >
                        <span className="text-xs text-white font-medium truncate">{char.name}</span>
                      </div>
                    </div>
                    <span className="text-sm text-gray-500 w-12 text-right">{char.count} falas</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Spectrums */}
          {stats.topSpectrums.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Espectros Politicos</h3>
              <div className="flex flex-wrap gap-2">
                {stats.topSpectrums.map(([spectrum, count], idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-gray-100 rounded-full text-sm"
                  >
                    {spectrum} <span className="text-gray-400">({count})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Top Keywords */}
          {stats.topKeywords.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Palavras-chave Mais Usadas</h3>
              <div className="flex flex-wrap gap-2">
                {stats.topKeywords.map(([keyword, count], idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs"
                  >
                    {keyword} <span className="text-blue-400">({count})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {stats.totalCalls === 0 && (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">📊</div>
              <p>Nenhuma estatistica disponivel ainda.</p>
              <p className="text-sm mt-2">Inicie um debate para ver as metricas.</p>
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
