"use client";

import { useState, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import {
  SpeechBubble,
  PathOptions,
  ChatInput,
  DebateHeader,
  FlowHistory,
  LearningPanel,
  DebugPanel,
  DirectorModal,
  PersonalityPoolModal,
  StatsModal,
  ExportModal,
  ChosenPathBanner,
  PathsModal,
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
  const [currentChosenPath, setCurrentChosenPath] = useState<string | null>(null); // Caminho escolhido no turno atual
  const [debugCalls, setDebugCalls] = useState<LLMCall[]>([]);
  const [sidebarTab, setSidebarTab] = useState<"debate" | "debug">("debate");
  const [characterTurns, setCharacterTurns] = useState<Record<string, number[]>>({}); // characterId -> turnNumbers[]
  const [characterIntents, setCharacterIntents] = useState<Record<string, string[]>>({}); // characterId -> intents[] (alinhado com turnNumbers)

  // Modal states
  const [showDirectorModal, setShowDirectorModal] = useState(false);
  const [showPoolModal, setShowPoolModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPathsModal, setShowPathsModal] = useState(false);

  const {
    tree,
    isLoaded,
    addNode,
    navigateTo,
    getCurrentNode,
    getPathToRoot,
    getTreeNodes,
    markChosenPath,
    getParentChosenPath,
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

  // Restaurar estado quando navegar para um nó (mas não durante loading)
  const isLoadingRef = useRef(false);
  isLoadingRef.current = isLoading;

  useEffect(() => {
    if (isLoadingRef.current) return;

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
    // Forçar atualização imediata da UI antes do fetch
    flushSync(() => {
      setIsLoading(true);
      setError(null);
      setUtterances([]);
      setPathOptions([]);
      setTeacherHint(null);
      setCurrentChosenPath(chosenPath?.label || null);
    });

    // Obter histórico recente para contexto
    const recentHistory = getRecentHistory(3);

    try {
      const response = await fetch("/api/debate/turn-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage,
          state,
          recentHistory,
          chosenPath,
          personalityPool,
        }),
      });

      if (!response.ok) {
        throw new Error("Erro ao processar turno");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Stream não disponível");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let currentState: ConversationState | null = null;
      let currentPathOptions: PathOption[] = [];
      let currentTeacherHint: string | null = null;
      const collectedUtterances: Utterance[] = [];
      const collectedDebugCalls: LLMCall[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Processar eventos SSE completos
        const events = buffer.split("\n\n");
        buffer = events.pop() || ""; // Manter último evento incompleto

        for (const eventBlock of events) {
          const lines = eventBlock.split("\n");
          let eventType = "";
          let eventData = "";

          for (const line of lines) {
            if (line.startsWith("event: ")) {
              eventType = line.slice(7);
            } else if (line.startsWith("data: ")) {
              eventData = line.slice(6);
            }
          }

          if (!eventType || !eventData) continue;

          try {
            const data = JSON.parse(eventData);

            switch (eventType) {
              case "setup":
              case "director":
                currentState = data.updatedState;
                currentPathOptions = data.pathOptions;
                currentTeacherHint = data.teacherHint;
                if (data.debugCalls) {
                  collectedDebugCalls.push(...data.debugCalls);
                  setDebugCalls((prev) => [...prev, ...data.debugCalls]);
                }
                setState(data.updatedState);
                break;

              case "utterance":
                collectedUtterances.push(data.utterance);
                if (data.debugCall) {
                  collectedDebugCalls.push(data.debugCall);
                  setDebugCalls((prev) => [...prev, data.debugCall]);
                }
                setUtterances([...collectedUtterances]);
                break;

              case "done":
                // Finalizar - adicionar nó à árvore
                if (currentState) {
                  addNode({
                    debateNode: currentState.currentNode,
                    utterances: collectedUtterances,
                    userMessage,
                    characters: currentState.characters,
                    pathOptions: currentPathOptions,
                  });

                  setPathOptions(currentPathOptions);
                  setTeacherHint(currentTeacherHint);

                  // Rastrear participação dos personagens e intents
                  const currentTurn = getTreeNodes().length + 1;
                  setCharacterTurns((prev) => {
                    const updated = { ...prev };
                    collectedUtterances.forEach((u) => {
                      if (!updated[u.characterId]) {
                        updated[u.characterId] = [];
                      }
                      if (!updated[u.characterId].includes(currentTurn)) {
                        updated[u.characterId] = [...updated[u.characterId], currentTurn];
                      }
                    });
                    return updated;
                  });

                  // Rastrear intents por personagem
                  setCharacterIntents((prev) => {
                    const updated = { ...prev };
                    collectedUtterances.forEach((u) => {
                      if (!updated[u.characterId]) {
                        updated[u.characterId] = [];
                      }
                      // Adicionar intent alinhado com o turno
                      updated[u.characterId] = [...updated[u.characterId], u.intent || ""];
                    });
                    return updated;
                  });

                  // debugCalls já foram adicionados em tempo real nos eventos setup/director/utterance

                  // Limpar o caminho escolhido (agora está salvo na árvore)
                  setCurrentChosenPath(null);
                }
                break;

              case "error":
                throw new Error(data.message);
            }
          } catch (parseError) {
            console.error("Erro ao parsear evento SSE:", parseError);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePathSelect = (option: PathOption) => {
    markChosenPath(option.label);
    // Passa string vazia como userMessage quando é só um caminho escolhido
    processTurn("", option);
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
    setCharacterTurns({});
    setCharacterIntents({});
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
        {/* Sidebar - fixa */}
        {showSidebar && hasHistory && (
          <aside className="w-80 h-screen bg-gray-50 border-r border-gray-200 hidden lg:flex flex-col sticky top-0">
            {/* Quick Actions */}
            <div className="p-2 border-b border-gray-200 bg-white">
              <div className="flex gap-1">
                <button
                  onClick={() => setShowDirectorModal(true)}
                  className="flex-1 px-2 py-1.5 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded transition-colors"
                  title="Ver prompts do Diretor"
                >
                  Diretor
                </button>
                <button
                  onClick={() => setShowPoolModal(true)}
                  className="flex-1 px-2 py-1.5 text-xs bg-purple-50 hover:bg-purple-100 text-purple-700 rounded transition-colors"
                  title="Ver pool de personalidades"
                >
                  Pool
                </button>
                <button
                  onClick={() => setShowStatsModal(true)}
                  className="flex-1 px-2 py-1.5 text-xs bg-green-50 hover:bg-green-100 text-green-700 rounded transition-colors"
                  title="Ver estatisticas"
                >
                  Stats
                </button>
                <button
                  onClick={() => setShowExportModal(true)}
                  className="flex-1 px-2 py-1.5 text-xs bg-orange-50 hover:bg-orange-100 text-orange-700 rounded transition-colors"
                  title="Exportar dados"
                >
                  Export
                </button>
              </div>
            </div>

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
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              {sidebarTab === "debate" ? (
                <>
                  <LearningPanel
                    node={state.currentNode}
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

            {/* Loading - só mostra se não tem utterances ainda */}
            {isLoading && utterances.length === 0 && (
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

            {/* Banner do caminho escolhido - usa estado local durante streaming, depois a árvore */}
            <ChosenPathBanner chosenPath={currentChosenPath || getParentChosenPath()} />

            {/* Utterances - mostra mesmo durante loading (streaming) */}
            {utterances.length > 0 && (
              <div className="mb-6">
                {utterances.map((utterance, idx) => {
                  const character = characters.find(
                    (c) => c.id === utterance.characterId
                  );
                  if (!character) return null;

                  // Buscar prompts deste personagem pelo nome
                  const characterPrompts = debugCalls.filter(
                    (call) => call.agent === "character" && call.characterName === character.name
                  );

                  return (
                    <SpeechBubble
                      key={`${utterance.characterId}-${idx}`}
                      utterance={utterance}
                      character={character}
                      characterPrompts={characterPrompts}
                      turnsParticipated={characterTurns[character.id] || []}
                      intentsPerTurn={(characterIntents[character.id] || []) as import("@/domain/types").IntentType[]}
                    />
                  );
                })}
                {/* Indicador de mais personagens chegando */}
                {isLoading && (
                  <div className="flex items-center gap-2 text-gray-500 text-sm py-4">
                    <div className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                    <span>Mais personagens respondendo...</span>
                  </div>
                )}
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
            {!isLoading && pathOptions.length > 0 && (
              <div>
                <PathOptions
                  options={pathOptions}
                  onSelect={handlePathSelect}
                  disabled={isLoading}
                />
                <button
                  onClick={() => setShowPathsModal(true)}
                  className="mt-2 w-full text-center text-sm text-indigo-600 hover:text-indigo-800 py-2"
                >
                  Ver todos os {pathOptions.length} caminhos
                </button>
              </div>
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
                  turnCount={turnCount}
                />
                <FlowHistory
                  treeNodes={treeNodes}
                  currentNodeId={tree.currentNodeId}
                  pathToRoot={pathToRoot}
                  onNavigate={handleNavigate}
                />
                {debugCalls.length > 0 && <DebugPanel calls={debugCalls} />}

                {/* Mobile Quick Actions */}
                <div className="bg-white rounded-lg shadow p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Acoes Rapidas</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setShowDirectorModal(true)}
                      className="px-3 py-2 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded transition-colors"
                    >
                      Diretor
                    </button>
                    <button
                      onClick={() => setShowPoolModal(true)}
                      className="px-3 py-2 text-xs bg-purple-50 hover:bg-purple-100 text-purple-700 rounded transition-colors"
                    >
                      Pool
                    </button>
                    <button
                      onClick={() => setShowStatsModal(true)}
                      className="px-3 py-2 text-xs bg-green-50 hover:bg-green-100 text-green-700 rounded transition-colors"
                    >
                      Estatisticas
                    </button>
                    <button
                      onClick={() => setShowExportModal(true)}
                      className="px-3 py-2 text-xs bg-orange-50 hover:bg-orange-100 text-orange-700 rounded transition-colors"
                    >
                      Exportar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <DirectorModal
        isOpen={showDirectorModal}
        onClose={() => setShowDirectorModal(false)}
        calls={debugCalls}
      />

      <PersonalityPoolModal
        isOpen={showPoolModal}
        onClose={() => setShowPoolModal(false)}
        pool={personalityPool}
      />

      <StatsModal
        isOpen={showStatsModal}
        onClose={() => setShowStatsModal(false)}
        debugCalls={debugCalls}
        characters={characters}
        turnCount={turnCount}
        utterances={utterances}
      />

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        debugCalls={debugCalls}
        characters={characters}
        treeNodes={treeNodes}
        state={state}
        personalityPool={personalityPool}
      />

      <PathsModal
        isOpen={showPathsModal}
        onClose={() => setShowPathsModal(false)}
        pathOptions={pathOptions}
        onSelect={handlePathSelect}
        disabled={isLoading}
      />
    </div>
  );
}
