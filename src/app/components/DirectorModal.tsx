"use client";

import { useState, useMemo } from "react";
import type { LLMCall } from "@/domain/types";

interface DirectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  calls: LLMCall[];
}

function formatDuration(ms?: number): string {
  if (!ms) return "";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

interface CollapsibleSectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function CollapsibleSection({ title, children, defaultOpen = false }: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-gray-200 mt-2 pt-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 w-full text-left font-medium"
      >
        <svg
          className={`w-3 h-3 transition-transform ${isOpen ? "rotate-90" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        {title}
      </button>
      {isOpen && (
        <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-x-auto max-h-60 overflow-y-auto whitespace-pre-wrap break-words border">
          {children}
        </pre>
      )}
    </div>
  );
}

export function DirectorModal({ isOpen, onClose, calls }: DirectorModalProps) {
  const [activeTab, setActiveTab] = useState<"setup" | "turns">("setup");

  // Separar chamadas de setup e turnos normais
  const { setupCalls, turnCalls } = useMemo(() => {
    const setup = calls.filter((c) => c.agent === "director-setup");
    const turns = calls.filter((c) => c.agent === "director");
    return { setupCalls: setup, turnCalls: turns };
  }, [calls]);

  const [selectedTurnIndex, setSelectedTurnIndex] = useState(0);

  if (!isOpen) return null;

  const hasSetup = setupCalls.length > 0;
  const hasTurns = turnCalls.length > 0;
  const selectedCall = activeTab === "setup" ? setupCalls[0] : turnCalls[selectedTurnIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-blue-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Diretor do Debate</h2>
            <p className="text-sm text-gray-600 mt-1">
              Visualize os prompts e respostas do agente diretor
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab("setup")}
            disabled={!hasSetup}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "setup"
                ? "text-purple-600 border-b-2 border-purple-600 bg-purple-50"
                : hasSetup
                ? "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                : "text-gray-300 cursor-not-allowed"
            }`}
          >
            Setup Inicial
            {hasSetup && (
              <span className="ml-2 text-xs bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full">
                {setupCalls.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("turns")}
            disabled={!hasTurns}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "turns"
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : hasTurns
                ? "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                : "text-gray-300 cursor-not-allowed"
            }`}
          >
            Turnos
            {hasTurns && (
              <span className="ml-2 text-xs bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full">
                {turnCalls.length}
              </span>
            )}
          </button>
        </div>

        {/* Turn Selector (só para aba de turnos) */}
        {activeTab === "turns" && hasTurns && turnCalls.length > 1 && (
          <div className="p-3 bg-gray-50 border-b flex gap-2 flex-wrap">
            {turnCalls.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedTurnIndex(idx)}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  selectedTurnIndex === idx
                    ? "bg-blue-500 text-white"
                    : "bg-white border text-gray-700 hover:bg-blue-50"
                }`}
              >
                Turno {idx + 1}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {!hasSetup && !hasTurns ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">🎬</div>
              <p>Nenhuma chamada do diretor registrada ainda.</p>
              <p className="text-sm mt-2">Inicie um debate para ver os prompts.</p>
            </div>
          ) : selectedCall ? (
            <div className="space-y-4">
              {/* Info */}
              <div className="bg-gray-100 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        activeTab === "setup"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {activeTab === "setup" ? "Setup Inicial" : `Turno ${selectedTurnIndex + 1}`}
                    </span>
                    {selectedCall.durationMs && (
                      <span className="text-sm text-gray-500">
                        {formatDuration(selectedCall.durationMs)}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(selectedCall.timestamp).toLocaleString("pt-BR")}
                  </span>
                </div>
              </div>

              {/* System Prompt */}
              <CollapsibleSection title="System Prompt" defaultOpen={false}>
                {selectedCall.prompt.system}
              </CollapsibleSection>

              {/* User Prompt */}
              <CollapsibleSection title="User Prompt" defaultOpen={true}>
                {selectedCall.prompt.user}
              </CollapsibleSection>

              {/* Response */}
              <CollapsibleSection title="Resposta (JSON)" defaultOpen={true}>
                {selectedCall.response}
              </CollapsibleSection>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              Selecione um turno para ver os detalhes.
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
