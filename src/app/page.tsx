"use client";

import { useState } from "react";
import {
  SpeechBubble,
  PathOptions,
  ChatInput,
  DebateHeader,
  FlowHistory,
  LearningPanel,
} from "./components";
import { emptyConversationState } from "@/domain";
import type {
  ConversationState,
  Utterance,
  PathOption,
  TurnHistoryItem,
  Character,
} from "@/domain/types";

interface TurnResponse {
  utterances: Utterance[];
  pathOptions: PathOption[];
  updatedState: ConversationState;
  generatedCharacters?: Character[];
  teacherHint: string | null;
}

export default function Home() {
  const [state, setState] = useState<ConversationState>(emptyConversationState);
  const [utterances, setUtterances] = useState<Utterance[]>([]);
  const [pathOptions, setPathOptions] = useState<PathOption[]>([]);
  const [teacherHint, setTeacherHint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [turnCount, setTurnCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<TurnHistoryItem[]>([]);
  const [showSidebar, setShowSidebar] = useState(true);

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
      const newTurnCount = turnCount + 1;

      // Adicionar ao historico
      const historyItem: TurnHistoryItem = {
        turnNumber: newTurnCount,
        node: data.updatedState.currentNode,
        utterances: data.utterances,
        userMessage,
        timestamp: new Date(),
      };

      setState(data.updatedState);
      setUtterances(data.utterances);
      setPathOptions(data.pathOptions);
      setTeacherHint(data.teacherHint);
      setTurnCount(newTurnCount);
      setHistory((prev) => [...prev, historyItem]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePathSelect = (option: PathOption) => {
    // Atualizar ultimo item do historico com o caminho escolhido
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const updated = [...prev];
      updated[updated.length - 1] = {
        ...updated[updated.length - 1],
        chosenPath: option.label,
      };
      return updated;
    });

    processTurn(`Quero ${option.label.toLowerCase()}`);
  };

  const handleReset = () => {
    setState(emptyConversationState);
    setUtterances([]);
    setPathOptions([]);
    setTeacherHint(null);
    setTurnCount(0);
    setError(null);
    setHistory([]);
  };

  // Usar personagens do estado (dinamicos)
  const characters = state.characters;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        {/* Sidebar */}
        {showSidebar && turnCount > 0 && (
          <aside className="w-80 min-h-screen bg-gray-50 border-r border-gray-200 p-4 space-y-4 hidden lg:block">
            <LearningPanel
              node={state.currentNode}
              utterances={utterances}
              turnCount={turnCount}
            />
            <FlowHistory history={history} currentTurn={turnCount} />
          </aside>
        )}

        {/* Main Content */}
        <main className="flex-1 min-h-screen">
          <div className="max-w-3xl mx-auto py-8 px-4">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                {turnCount > 0 && (
                  <button
                    onClick={() => setShowSidebar(!showSidebar)}
                    className="lg:hidden p-2 text-gray-600 hover:text-gray-900"
                    title="Toggle sidebar"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                )}
                <h1 className="text-2xl font-bold text-gray-900">
                  Roguelike de Politica
                </h1>
              </div>
              {turnCount > 0 && (
                <button
                  onClick={handleReset}
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Novo debate
                </button>
              )}
            </div>

            {/* Debate Header - só mostra se tiver tema */}
            {state.currentNode.topic && (
              <DebateHeader node={state.currentNode} turnCount={turnCount} />
            )}

            {/* Loading */}
            {isLoading && (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
                <p className="mt-2 text-gray-600">
                  {turnCount === 0 ? "Preparando debate..." : "Processando..."}
                </p>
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
              <div className="text-center py-12 text-gray-600">
                <div className="text-4xl mb-4">🎭</div>
                <h2 className="text-xl font-semibold mb-2">Bem-vindo ao debate!</h2>
                <p className="text-sm max-w-md mx-auto">
                  Digite um tema político que você quer explorar.
                  Personagens serão criados para debater o assunto.
                </p>
                <div className="mt-4 text-xs text-gray-400">
                  Exemplos: reforma tributária, saúde pública, educação, segurança
                </div>
              </div>
            )}

            {/* Input */}
            <div className="mt-6">
              <ChatInput
                onSubmit={processTurn}
                disabled={isLoading}
                placeholder={
                  turnCount === 0
                    ? "Digite um tema político para debater..."
                    : "Continue a discussao..."
                }
              />
            </div>

            {/* Mobile: Learning Panel */}
            {turnCount > 0 && (
              <div className="mt-6 lg:hidden">
                <LearningPanel
                  node={state.currentNode}
                  utterances={utterances}
                  turnCount={turnCount}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
