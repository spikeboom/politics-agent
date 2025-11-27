import type { HistoryNode, PathOption, Character } from "@/domain/types";

/**
 * Estrutura do contexto entre turnos
 */
export interface TurnContext {
  recentSummaries: string;
  chosenPath?: {
    label: string;
    type: string;
  };
  currentFocus: string;
  currentDispute?: string;
}

/**
 * Monta contexto a partir do histórico de turnos
 * Usado para dar contexto ao Director e aos Personagens
 *
 * @param history - Array de nós do histórico (do mais antigo ao mais recente)
 * @param chosenPath - Caminho escolhido pelo usuário (se houver)
 * @param maxTurns - Máximo de turnos para incluir no resumo (default: 3)
 */
export function buildContext(
  history: HistoryNode[],
  chosenPath?: PathOption,
  maxTurns: number = 3
): string {
  // Pegar últimos N turnos
  const recentTurns = history.slice(-maxTurns);

  if (recentTurns.length === 0) {
    return chosenPath
      ? `O usuário quer explorar: "${chosenPath.label}" (${chosenPath.type})`
      : "Este é o início do debate.";
  }

  // Montar resumos dos turnos
  const turnSummaries = recentTurns
    .map((node) => {
      const summaries = node.utterances
        .map((u) => {
          const character = node.characters.find(
            (c) => c.id === u.characterId
          );
          const charName = character?.name || "Desconhecido";
          const spectrum = character?.spectrum || "?";
          return `- ${charName} (${spectrum}): ${u.summary}`;
        })
        .join("\n");

      return `### Turno ${node.turnNumber}: ${node.debateNode.focus}
${summaries}`;
    })
    .join("\n\n");

  // Montar contexto completo
  let context = `## Resumo dos últimos turnos\n\n${turnSummaries}`;

  // Adicionar caminho escolhido
  if (chosenPath) {
    context += `\n\n## Direção escolhida pelo usuário\nO usuário quer: "${chosenPath.label}" (${chosenPath.type})`;
  }

  // Adicionar foco e disputa atual (do último turno)
  const lastTurn = recentTurns[recentTurns.length - 1];
  if (lastTurn) {
    context += `\n\n## Estado atual\n- Foco: ${lastTurn.debateNode.focus}`;
    if (lastTurn.debateNode.centralDispute) {
      context += `\n- Disputa central: ${lastTurn.debateNode.centralDispute}`;
    }
  }

  return context;
}

/**
 * Monta contexto mais curto para os personagens
 * Focado no que foi dito e no caminho escolhido
 */
export function buildCharacterContext(
  history: HistoryNode[],
  chosenPath?: PathOption,
  characters?: Character[]
): string {
  const lastTurn = history[history.length - 1];

  if (!lastTurn) {
    return chosenPath
      ? `O usuário quer explorar: "${chosenPath.label}"`
      : "";
  }

  // Resumo do que cada um disse no turno anterior
  const lastSummaries = lastTurn.utterances
    .map((u) => {
      const character =
        characters?.find((c) => c.id === u.characterId) ||
        lastTurn.characters.find((c) => c.id === u.characterId);
      const charName = character?.name || "Outro";
      return `- ${charName}: "${u.summary}"`;
    })
    .join("\n");

  let context = `No turno anterior:\n${lastSummaries}`;

  if (chosenPath) {
    context += `\n\nO usuário escolheu: "${chosenPath.label}"`;
  }

  return context;
}

/**
 * Obtém o caminho até a raiz a partir de um nó
 */
export function getHistoryPath(
  nodes: Record<string, HistoryNode>,
  currentNodeId: string | null
): HistoryNode[] {
  const path: HistoryNode[] = [];
  let currentId = currentNodeId;

  while (currentId) {
    const node = nodes[currentId];
    if (!node) break;

    path.unshift(node); // Adiciona no início
    currentId = node.parentId;
  }

  return path;
}
