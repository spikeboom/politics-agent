"use client";

import { useState, useEffect, useRef } from "react";
import {
  SpeechBubble,
  PathOptions,
  ChatInput,
  DebateHeader,
  FlowHistory,
  LearningPanel,
  DebugPanel,
} from "./components";
import { useHistoryTree } from "@/hooks/useHistoryTree";
import { usePersonalityPool } from "@/hooks/usePersonalityPool";
import { emptyConversationState } from "@/domain";
import type {
  ConversationState,
  Utterance,
  PathOption,
  Character,
  HistoryNode,
  LLMCall,
} from "@/domain/types";

interface TurnResponse {
  utterances: Utterance[];
  pathOptions: PathOption[];
  updatedState: ConversationState;
  generatedCharacters?: Character[];
  swappedCharacter?: Character;
  teacherHint: string | null;
  debugCalls?: LLMCall[];
}

export default function Home() {
  const [state, setState] = useState<ConversationState>(emptyConversationState);
  const [utterances, setUtterances] = useState<Utterance[]>([]);
  const [pathOptions, setPathOptions] = useState<PathOption[]>([]);
  const [teacherHint, setTeacherHint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [pendingPath, setPendingPath] = useState<PathOption | null>(null);
  const [debugCalls, setDebugCalls] = useState<LLMCall[]>([]);
  const [sidebarTab, setSidebarTab] = useState<"debate" | "debug">("debate");
  const [swapNotification, setSwapNotification] = useState<string | null>(null);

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

  const {
    pool: personalityPool,
    isLoaded: poolLoaded,
    hasPool,
    generatePool,
    resetPool,
    isLoading: poolLoading,
  } = usePersonalityPool();

  // Gerar pool de personalidades se não existir (nova sessão)
  const poolGeneratedRef = useRef(false);
  useEffect(() => {
    if (poolLoaded && !hasPool && !poolLoading && !poolGeneratedRef.current) {
      poolGeneratedRef.current = true;
      generatePool();
    }
  }, [poolLoaded, hasPool, poolLoading, generatePool]);

  // Helper: obter últimos N turnos para contexto
  const getRecentHistory = (maxTurns: number = 3): HistoryNode[] => {
    const path = getPathToRoot();
    const nodes: HistoryNode[] = [];

    for (const nodeId of path.slice(-maxTurns)) {
      const node = tree.nodes[nodeId];
      if (node) nodes.push(node);
    }

    return nodes;
  };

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

  const processTurn = async (userMessage: string, chosenPath?: PathOption) => {
    setIsLoading(true);
    setError(null);

    // Obter histórico recente para contexto
    const recentHistory = getRecentHistory(3);

    try {
      const response = await fetch("/api/debate/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage,
          state,
          recentHistory,
          chosenPath,
          personalityPool, // Passar pool para rotação
        }),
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

      // Notificar troca de personagem
      if (data.swappedCharacter) {
        setSwapNotification(
          `Novo personagem: ${data.swappedCharacter.name} (${data.swappedCharacter.spectrum})`
        );
        // Limpar notificação após 5 segundos
        setTimeout(() => setSwapNotification(null), 5000);
      }

      // Acumular debug calls
      if (data.debugCalls) {
        setDebugCalls((prev) => [...prev, ...data.debugCalls!]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePathSelect = (option: PathOption) => {
    // Marcar caminho escolhido no nó atual
    markChosenPath(option.label);
    // Passar o caminho escolhido para o processTurn
    processTurn(`Quero ${option.label.toLowerCase()}`, option);
  };

  const handleNavigate = (nodeId: string) => {
    navigateTo(nodeId);
    setTeacherHint(null);
  };

  const handleReset = () => {
    resetHistory();
    resetPool(); // Limpar pool para gerar novas personalidades na próxima sessão
    poolGeneratedRef.current = false; // Permitir geração de novo pool
    setState(emptyConversationState);
    setUtterances([]);
    setPathOptions([]);
    setTeacherHint(null);
    setError(null);
    setDebugCalls([]);
    setSidebarTab("debate");
    setSwapNotification(null);
  };

  const characters = state.characters;
  const treeNodes = getTreeNodes();
  const pathToRoot = getPathToRoot();
  const turnCount = treeNodes.length;
  const atOldNode = isAtOldNode();

  // Aguardar carregar localStorage e pool de personalidades
  if (!isLoaded || !poolLoaded) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-500">Carregando...</div>
      </div>
    );
  }

  // Mostrar loading enquanto gera o pool de personalidades
  if (poolLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Preparando personalidades...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        {/* Sidebar */}
        {showSidebar && hasHistory && (
          <aside className="w-80 min-h-screen bg-gray-50 border-r border-gray-200 hidden lg:block">
            {/* Tabs */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setSidebarTab("debate")}
                className={`flex-1 px-4 py-2 text-sm font-medium ${
                  sidebarTab === "debate"
                    ? "text-blue-600 border-b-2 border-blue-600 bg-white"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Debate
              </button>
              <button
                onClick={() => setSidebarTab("debug")}
                className={`flex-1 px-4 py-2 text-sm font-medium ${
                  sidebarTab === "debug"
                    ? "text-blue-600 border-b-2 border-blue-600 bg-white"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Debug
                {debugCalls.length > 0 && (
                  <span className="ml-1 text-xs bg-gray-200 px-1.5 py-0.5 rounded-full">
                    {debugCalls.length}
                  </span>
                )}
              </button>
            </div>

            {/* Tab Content */}
            <div className="p-4 space-y-4 overflow-y-auto" style={{ maxHeight: "calc(100vh - 41px)" }}>
              {sidebarTab === "debate" ? (
                <>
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
                </>
              ) : (
                <DebugPanel calls={debugCalls} />
              )}
            </div>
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
                {utterances.map((utterance, idx) => {
                  const character = characters.find(
                    (c) => c.id === utterance.characterId
                  );
                  if (!character) return null;
                  return (
                    <SpeechBubble
                      key={`${utterance.characterId}-${idx}`}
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

            {/* Swap Notification */}
            {swapNotification && (
              <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-lg mb-4 animate-pulse">
                <p className="text-indigo-800 text-sm">
                  <span className="font-semibold">Rotacao:</span> {swapNotification}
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
                {debugCalls.length > 0 && <DebugPanel calls={debugCalls} />}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
