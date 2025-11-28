"use client";

import { useState } from "react";
import type { Character, Utterance, LLMCall } from "@/domain/types";
import { CharacterModal } from "./CharacterModal";

interface SpeechBubbleProps {
  utterance: Utterance;
  character: Character;
  characterPrompts?: LLMCall[]; // Prompts deste personagem
  turnsParticipated?: number[]; // Turnos em que participou
}

const spectrumColors: Record<string, string> = {
  liberal: "border-blue-500 bg-blue-50",
  socialdemocrata: "border-red-500 bg-red-50",
  conservador: "border-amber-600 bg-amber-50",
  progressista: "border-purple-500 bg-purple-50",
  libertario: "border-yellow-500 bg-yellow-50",
  centrista: "border-gray-500 bg-gray-50",
};

const spectrumBadge: Record<string, string> = {
  liberal: "bg-blue-100 text-blue-800",
  socialdemocrata: "bg-red-100 text-red-800",
  conservador: "bg-amber-100 text-amber-800",
  progressista: "bg-purple-100 text-purple-800",
  libertario: "bg-yellow-100 text-yellow-800",
  centrista: "bg-gray-100 text-gray-800",
};

// Cor padrão para espectros malucos/customizados
const defaultColor = "border-indigo-500 bg-indigo-50";
const defaultBadge = "bg-indigo-100 text-indigo-800";

export function SpeechBubble({
  utterance,
  character,
  characterPrompts = [],
  turnsParticipated = [],
}: SpeechBubbleProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const colorClass = spectrumColors[character.spectrum] || defaultColor;
  const badgeClass = spectrumBadge[character.spectrum] || defaultBadge;

  return (
    <>
      <div className={`rounded-lg border-l-4 p-4 mb-4 ${colorClass}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900">{character.name}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${badgeClass}`}>
              {character.spectrum}
            </span>
            {!character.isClassic && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                maluco
              </span>
            )}
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="text-gray-400 hover:text-gray-600 text-sm flex items-center gap-1"
            title="Ver detalhes do personagem"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            info
          </button>
        </div>

        <div className="text-gray-800 whitespace-pre-line mb-3">
          {utterance.miniSpeech}
        </div>

        <div className="border-t border-gray-200 pt-3 mt-3">
          <p className="text-sm text-amber-700 font-medium">
            {utterance.questionToUser}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 mt-2">
          {utterance.keywords.map((kw) => (
            <span
              key={kw}
              className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded"
            >
              {kw}
            </span>
          ))}
        </div>
      </div>

      <CharacterModal
        character={character}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        prompts={characterPrompts}
        turnsParticipated={turnsParticipated}
      />
    </>
  );
}
