"use client";

import { useState } from "react";
import type { Character, LLMCall, IntentType } from "@/domain/types";

// Mapeamento de intent para label legível
const intentLabels: Record<IntentType, string> = {
  apresentar_argumento: "Apresentar Argumento",
  criticar: "Criticar",
  conciliar: "Conciliar",
  contextualizar: "Contextualizar",
  perguntar: "Perguntar",
  defender: "Defender",
};

interface CharacterModalProps {
  character: Character;
  isOpen: boolean;
  onClose: () => void;
  prompts: LLMCall[]; // Prompts deste personagem
  turnsParticipated: number[]; // Números dos turnos em que participou
  intentsPerTurn?: IntentType[]; // Intent de cada turno (alinhado com turnsParticipated)
  currentIntent?: IntentType; // Intent do turno atual
}

export function CharacterModal({
  character,
  isOpen,
  onClose,
  prompts,
  turnsParticipated,
  intentsPerTurn = [],
  currentIntent,
}: CharacterModalProps) {
  const [selectedPromptIndex, setSelectedPromptIndex] = useState(0);

  if (!isOpen) return null;

  const selectedPrompt = prompts[selectedPromptIndex];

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
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{character.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                character.isClassic
                  ? "bg-blue-100 text-blue-800"
                  : "bg-purple-100 text-purple-800"
              }`}>
                {character.spectrum}
              </span>
              <span className="text-xs text-gray-500">
                {character.isClassic ? "Clássico" : "Maluco"}
              </span>
              <span className="text-xs text-gray-400">|</span>
              <span className="text-xs text-gray-500">
                Tom: {character.tone}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Descrição e Goals */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-700 mb-2">Descrição</h3>
            <p className="text-gray-600 text-sm">{character.description}</p>

            <h3 className="font-semibold text-gray-700 mt-4 mb-2">Objetivos</h3>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {character.goals.map((goal, i) => (
                <li key={i}>{goal}</li>
              ))}
            </ul>
          </div>

          {/* Intent Atual */}
          {currentIntent && (
            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-700 mb-2">Intent Atual</h3>
              <span className="bg-blue-200 text-blue-800 text-sm px-3 py-1 rounded-full">
                {intentLabels[currentIntent] || currentIntent}
              </span>
            </div>
          )}

          {/* Turnos Participados com Intents */}
          <div className="bg-green-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-700 mb-2">Turnos Participados</h3>
            {turnsParticipated.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {turnsParticipated.map((turn, idx) => {
                  const intent = intentsPerTurn[idx];
                  return (
                    <div
                      key={turn}
                      className="bg-green-200 text-green-800 text-sm px-3 py-1 rounded-full flex items-center gap-1"
                    >
                      <span>Turno {turn}</span>
                      {intent && (
                        <span className="text-green-600 text-xs">
                          ({intentLabels[intent] || intent})
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Ainda não participou de nenhum turno.</p>
            )}
          </div>

          {/* Prompts */}
          <div className="bg-amber-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-700 mb-2">
              Prompts ({prompts.length})
            </h3>

            {prompts.length > 0 ? (
              <>
                {/* Seletor de turno */}
                {prompts.length > 1 && (
                  <div className="flex gap-2 mb-3 flex-wrap">
                    {prompts.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedPromptIndex(idx)}
                        className={`px-3 py-1 text-sm rounded ${
                          selectedPromptIndex === idx
                            ? "bg-amber-500 text-white"
                            : "bg-amber-200 text-amber-800 hover:bg-amber-300"
                        }`}
                      >
                        Turno {turnsParticipated[idx] || idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                {/* Prompt selecionado */}
                {selectedPrompt && (
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                        System Prompt
                      </h4>
                      <pre className="bg-white border rounded p-3 text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {selectedPrompt.prompt.system}
                      </pre>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                        User Prompt
                      </h4>
                      <pre className="bg-white border rounded p-3 text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {selectedPrompt.prompt.user}
                      </pre>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                        Resposta
                      </h4>
                      <pre className="bg-white border rounded p-3 text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {selectedPrompt.response}
                      </pre>
                    </div>
                    {selectedPrompt.durationMs && (
                      <p className="text-xs text-gray-400">
                        Tempo: {selectedPrompt.durationMs}ms
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="text-gray-500 text-sm">Nenhum prompt disponível.</p>
            )}
          </div>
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
