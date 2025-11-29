"use client";

import { useState } from "react";
import type { Character, Utterance, LLMCall, IntentType } from "@/domain/types";
import { CharacterModal } from "./CharacterModal";

interface SpeechBubbleProps {
  utterance: Utterance;
  character: Character;
  characterPrompts?: LLMCall[]; // Prompts deste personagem
  turnsParticipated?: number[]; // Turnos em que participou
  intentsPerTurn?: IntentType[]; // Intent de cada turno (alinhado com turnsParticipated)
}

// Paleta expandida de cores leves (20 cores distintas)
const colorPalette = [
  { border: "border-rose-400", bg: "bg-rose-50", badge: "bg-rose-100 text-rose-700" },
  { border: "border-pink-400", bg: "bg-pink-50", badge: "bg-pink-100 text-pink-700" },
  { border: "border-fuchsia-400", bg: "bg-fuchsia-50", badge: "bg-fuchsia-100 text-fuchsia-700" },
  { border: "border-purple-400", bg: "bg-purple-50", badge: "bg-purple-100 text-purple-700" },
  { border: "border-violet-400", bg: "bg-violet-50", badge: "bg-violet-100 text-violet-700" },
  { border: "border-indigo-400", bg: "bg-indigo-50", badge: "bg-indigo-100 text-indigo-700" },
  { border: "border-blue-400", bg: "bg-blue-50", badge: "bg-blue-100 text-blue-700" },
  { border: "border-sky-400", bg: "bg-sky-50", badge: "bg-sky-100 text-sky-700" },
  { border: "border-cyan-400", bg: "bg-cyan-50", badge: "bg-cyan-100 text-cyan-700" },
  { border: "border-teal-400", bg: "bg-teal-50", badge: "bg-teal-100 text-teal-700" },
  { border: "border-emerald-400", bg: "bg-emerald-50", badge: "bg-emerald-100 text-emerald-700" },
  { border: "border-green-400", bg: "bg-green-50", badge: "bg-green-100 text-green-700" },
  { border: "border-lime-400", bg: "bg-lime-50", badge: "bg-lime-100 text-lime-700" },
  { border: "border-yellow-400", bg: "bg-yellow-50", badge: "bg-yellow-100 text-yellow-700" },
  { border: "border-amber-400", bg: "bg-amber-50", badge: "bg-amber-100 text-amber-700" },
  { border: "border-orange-400", bg: "bg-orange-50", badge: "bg-orange-100 text-orange-700" },
  { border: "border-red-400", bg: "bg-red-50", badge: "bg-red-100 text-red-700" },
  { border: "border-stone-400", bg: "bg-stone-50", badge: "bg-stone-100 text-stone-700" },
  { border: "border-zinc-400", bg: "bg-zinc-50", badge: "bg-zinc-100 text-zinc-700" },
  { border: "border-slate-400", bg: "bg-slate-50", badge: "bg-slate-100 text-slate-700" },
];

// Gera um índice consistente baseado no ID do personagem
function hashStringToIndex(str: string, max: number): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash) % max;
}

// Obtém cores baseadas no ID do personagem (consistente entre turnos)
function getCharacterColors(characterId: string) {
  const index = hashStringToIndex(characterId, colorPalette.length);
  return colorPalette[index];
}

export function SpeechBubble({
  utterance,
  character,
  characterPrompts = [],
  turnsParticipated = [],
  intentsPerTurn = [],
}: SpeechBubbleProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const colors = getCharacterColors(character.id);
  const colorClass = `${colors.border} ${colors.bg}`;
  const badgeClass = colors.badge;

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

        <div className="text-gray-800 whitespace-pre-line">
          {utterance.miniSpeech}
        </div>
      </div>

      <CharacterModal
        character={character}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        prompts={characterPrompts}
        turnsParticipated={turnsParticipated}
        intentsPerTurn={intentsPerTurn}
        currentIntent={utterance.intent}
      />
    </>
  );
}
