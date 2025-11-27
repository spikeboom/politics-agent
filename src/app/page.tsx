"use client";

import { useState } from "react";
import { SpeechBubble, PathOptions, ChatInput, DebateHeader } from "./components";
import { initialConversationState, characters } from "@/domain";
import type { ConversationState, Utterance, PathOption } from "@/domain/types";

interface TurnResponse {
  utterances: Utterance[];
  pathOptions: PathOption[];
  updatedState: ConversationState;
  teacherHint: string | null;
}

export default function Home() {
  const [state, setState] = useState<ConversationState>(initialConversationState);
  const [utterances, setUtterances] = useState<Utterance[]>([]);
  const [pathOptions, setPathOptions] = useState<PathOption[]>([]);
  const [teacherHint, setTeacherHint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [turnCount, setTurnCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const processTurn = async (userMessage: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/debate/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage, state }),
      });

      if (!response.ok) {
        throw new Error("Erro ao processar turno");
      }

      const data: TurnResponse = await response.json();

      setState(data.updatedState);
      setUtterances(data.utterances);
      setPathOptions(data.pathOptions);
      setTeacherHint(data.teacherHint);
      setTurnCount((t) => t + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePathSelect = (option: PathOption) => {
    processTurn(`Quero ${option.label.toLowerCase()}`);
  };

  const handleReset = () => {
    setState(initialConversationState);
    setUtterances([]);
    setPathOptions([]);
    setTeacherHint(null);
    setTurnCount(0);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-3xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Roguelike de Politica
          </h1>
          <button
            onClick={handleReset}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Reiniciar
          </button>
        </div>

        {/* Debate Header */}
        <DebateHeader node={state.currentNode} turnCount={turnCount} />

        {/* Loading */}
        {isLoading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
            <p className="mt-2 text-gray-600">Processando debate...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Utterances */}
        {!isLoading && utterances.length > 0 && (
          <div className="mb-6">
            {utterances.map((utterance) => {
              const character = characters.find(
                (c) => c.id === utterance.characterId
              );
              if (!character) return null;
              return (
                <SpeechBubble
                  key={utterance.characterId}
                  utterance={utterance}
                  character={character}
                />
              );
            })}
          </div>
        )}

        {/* Teacher Hint */}
        {teacherHint && (
          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-4">
            <p className="text-yellow-800">
              <span className="font-semibold">Professor:</span> {teacherHint}
            </p>
          </div>
        )}

        {/* Path Options */}
        {!isLoading && (
          <PathOptions
            options={pathOptions}
            onSelect={handlePathSelect}
            disabled={isLoading}
          />
        )}

        {/* Welcome message */}
        {turnCount === 0 && !isLoading && (
          <div className="text-center py-8 text-gray-600">
            <p className="mb-2">Bem-vindo ao debate!</p>
            <p className="text-sm">
              Digite uma pergunta ou tema para comecar a discussao.
            </p>
          </div>
        )}

        {/* Input */}
        <div className="mt-6">
          <ChatInput
            onSubmit={processTurn}
            disabled={isLoading}
            placeholder={
              turnCount === 0
                ? "Ex: Por que ha tanta discussao sobre privatizar estatais?"
                : "Continue a discussao..."
            }
          />
        </div>
      </div>
    </div>
  );
}
