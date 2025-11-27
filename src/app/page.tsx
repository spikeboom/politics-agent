"use client";

import { useState, useEffect } from "react";
import {
  SpeechBubble,
  PathOptions,
  ChatInput,
  DebateHeader,
  FlowHistory,
  LearningPanel,
} from "./components";
import { useHistoryTree } from "@/hooks/useHistoryTree";
import { emptyConversationState } from "@/domain";
import type {
  ConversationState,
  Utterance,
  PathOption,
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
  const [error, setError] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);

  const {
    tree,
    isLoaded,
    addNode,
    navigateTo,
    getCurrentNode,
    getPathToRoot,
    getTreeNodes,
    markChosenPath,
    reset: resetHistory,
    isAtOldNode,
    hasHistory,
  } = useHistoryTree();

  // Restaurar estado quando navegar para um nó
  useEffect(() => {
    const currentNode = getCurrentNode();
    if (currentNode) {
      setState({
        ...emptyConversationState,
        currentNode: currentNode.debateNode,
        characters: currentNode.characters,
      });
      setUtterances(currentNode.utterances);
      setPathOptions(currentNode.pathOptions);
    }
  }, [tree.currentNodeId, getCurrentNode]);

  const processTurn = async (userMessage: string) => {
    setIsLoading(true);
    setError(null);

    // Se estiver em nó antigo, marcar que está criando branch
    const isCreatingBranch = isAtOldNode();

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

      // Adicionar nó à árvore
      addNode({
        debateNode: data.updatedState.currentNode,
        utterances: data.utterances,
        userMessage,
        characters: data.updatedState.characters,
        pathOptions: data.pathOptions,
      });

      setState(data.updatedState);
      setUtterances(data.utterances);
      setPathOptions(data.pathOptions);
      setTeacherHint(data.teacherHint);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePathSelect = (option: PathOption) => {
    // Marcar caminho escolhido no nó atual
    markChosenPath(option.label);
    processTurn(`Quero ${option.label.toLowerCase()}`);
  };

  const handleNavigate = (nodeId: string) => {
    navigateTo(nodeId);
    setTeacherHint(null);
  };

  const handleReset = () => {
    resetHistory();
    setState(emptyConversationState);
    setUtterances([]);
    setPathOptions([]);
    setTeacherHint(null);
    setError(null);
  };

  const characters = state.characters;
  const treeNodes = getTreeNodes();
  const pathToRoot = getPathToRoot();
  const turnCount = treeNodes.length;
  const atOldNode = isAtOldNode();

  // Aguardar carregar localStorage
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-500">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        {/* Sidebar */}
        {showSidebar && hasHistory && (
          <aside className="w-80 min-h-screen bg-gray-50 border-r border-gray-200 p-4 space-y-4 hidden lg:block">
            <LearningPanel
              node={state.currentNode}
              utterances={utterances}
              turnCount={turnCount}
            />
            <FlowHistory
              treeNodes={treeNodes}
              currentNodeId={tree.currentNodeId}
              pathToRoot={pathToRoot}
              onNavigate={handleNavigate}
            />
          </aside>
        )}

        {/* Main Content */}
        <main className="flex-1 min-h-screen">
          <div className="max-w-3xl mx-auto py-8 px-4">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                {hasHistory && (
                  <button
                    onClick={() => setShowSidebar(!showSidebar)}
                    className="lg:hidden p-2 text-gray-600 hover:text-gray-900"
                    title="Toggle sidebar"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    </svg>
                  </button>
                )}
                <h1 className="text-2xl font-bold text-gray-900">
                  Roguelike de Politica
                </h1>
              </div>
              {hasHistory && (
                <button
                  onClick={handleReset}
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Novo debate
                </button>
              )}
            </div>

            {/* Alerta de nó antigo */}
            {atOldNode && (
              <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg mb-4">
                <p className="text-sm text-purple-800">
                  <span className="font-semibold">Você está no passado!</span>{" "}
                  Enviar uma mensagem criará um novo caminho alternativo.
                </p>
              </div>
            )}

            {/* Debate Header - só mostra se tiver tema */}
            {state.currentNode.topic && (
              <DebateHeader
                node={state.currentNode}
                turnCount={getCurrentNode()?.turnNumber || 0}
              />
            )}

            {/* Loading */}
            {isLoading && (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
                <p className="mt-2 text-gray-600">
                  {!hasHistory ? "Preparando debate..." : "Processando..."}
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
            {!hasHistory && !isLoading && (
              <div className="text-center py-12 text-gray-600">
                <div className="text-4xl mb-4">🎭</div>
                <h2 className="text-xl font-semibold mb-2">
                  Bem-vindo ao debate!
                </h2>
                <p className="text-sm max-w-md mx-auto">
                  Digite um tema político que você quer explorar. Personagens
                  serão criados para debater o assunto.
                </p>
                <div className="mt-4 text-xs text-gray-400">
                  Exemplos: reforma tributária, saúde pública, educação,
                  segurança
                </div>
              </div>
            )}

            {/* Input */}
            <div className="mt-6">
              <ChatInput
                onSubmit={processTurn}
                disabled={isLoading}
                placeholder={
                  !hasHistory
                    ? "Digite um tema político para debater..."
                    : atOldNode
                    ? "Criar novo caminho a partir daqui..."
                    : "Continue a discussao..."
                }
              />
            </div>

            {/* Mobile: Panels */}
            {hasHistory && (
              <div className="mt-6 lg:hidden space-y-4">
                <LearningPanel
                  node={state.currentNode}
                  utterances={utterances}
                  turnCount={turnCount}
                />
                <FlowHistory
                  treeNodes={treeNodes}
                  currentNodeId={tree.currentNodeId}
                  pathToRoot={pathToRoot}
                  onNavigate={handleNavigate}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
