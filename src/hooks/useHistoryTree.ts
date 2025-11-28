"use client";

import { useState, useCallback, useEffect } from "react";
import type {
  HistoryTree,
  HistoryNode,
  DebateNode,
  Utterance,
  Character,
  PathOption,
} from "@/domain/types";
import { saveHistoryTree, loadHistoryTree, clearHistoryTree } from "@/lib/storage";

const createEmptyTree = (): HistoryTree => ({
  nodes: {},
  currentNodeId: null,
  rootId: null,
});

export function useHistoryTree() {
  const [tree, setTree] = useState<HistoryTree>(createEmptyTree);
  const [isLoaded, setIsLoaded] = useState(false);

  // Carregar do localStorage na inicialização
  useEffect(() => {
    const saved = loadHistoryTree();
    if (saved && Object.keys(saved.nodes).length > 0) {
      setTree(saved);
    }
    setIsLoaded(true);
  }, []);

  // Salvar no localStorage quando mudar
  useEffect(() => {
    if (isLoaded && Object.keys(tree.nodes).length > 0) {
      saveHistoryTree(tree);
    }
  }, [tree, isLoaded]);

  // Adicionar novo nó
  const addNode = useCallback(
    (data: {
      debateNode: DebateNode;
      utterances: Utterance[];
      userMessage: string;
      characters: Character[];
      pathOptions: PathOption[];
      chosenPath?: string;
    }) => {
      setTree((prev) => {
        const nodeId = `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const parentId = prev.currentNodeId;

        // Calcular número do turno
        let turnNumber = 1;
        if (parentId && prev.nodes[parentId]) {
          turnNumber = prev.nodes[parentId].turnNumber + 1;
        }

        // Determinar label do branch
        let branchLabel: string | undefined;
        if (parentId && prev.nodes[parentId]) {
          const parent = prev.nodes[parentId];
          if (parent.children.length > 0) {
            // É um branch novo
            branchLabel = `alternativo ${parent.children.length}`;
          }
        }

        const newNode: HistoryNode = {
          id: nodeId,
          parentId,
          children: [],
          turnNumber,
          branchLabel,
          debateNode: data.debateNode,
          utterances: data.utterances,
          userMessage: data.userMessage,
          chosenPath: data.chosenPath,
          timestamp: new Date(),
          characters: data.characters,
          pathOptions: data.pathOptions,
        };

        // Atualizar parent com novo filho
        const updatedNodes = { ...prev.nodes, [nodeId]: newNode };
        if (parentId && updatedNodes[parentId]) {
          updatedNodes[parentId] = {
            ...updatedNodes[parentId],
            children: [...updatedNodes[parentId].children, nodeId],
          };
        }

        return {
          nodes: updatedNodes,
          currentNodeId: nodeId,
          rootId: prev.rootId || nodeId,
        };
      });
    },
    []
  );

  // Navegar para um nó específico
  const navigateTo = useCallback((nodeId: string) => {
    setTree((prev) => {
      if (!prev.nodes[nodeId]) return prev;
      return { ...prev, currentNodeId: nodeId };
    });
  }, []);

  // Obter nó atual
  const getCurrentNode = useCallback((): HistoryNode | null => {
    if (!tree.currentNodeId) return null;
    return tree.nodes[tree.currentNodeId] || null;
  }, [tree]);

  // Obter caminho até o nó atual (para highlight)
  const getPathToRoot = useCallback((): string[] => {
    const path: string[] = [];
    let currentId = tree.currentNodeId;

    while (currentId) {
      path.unshift(currentId);
      const node = tree.nodes[currentId];
      currentId = node?.parentId || null;
    }

    return path;
  }, [tree]);

  // Obter todos os nós em ordem de árvore (DFS)
  const getTreeNodes = useCallback((): Array<{ node: HistoryNode; depth: number }> => {
    const result: Array<{ node: HistoryNode; depth: number }> = [];

    const traverse = (nodeId: string, depth: number) => {
      const node = tree.nodes[nodeId];
      if (!node) return;

      result.push({ node, depth });

      node.children.forEach((childId) => {
        traverse(childId, depth + 1);
      });
    };

    if (tree.rootId) {
      traverse(tree.rootId, 0);
    }

    return result;
  }, [tree]);

  // Marcar caminho escolhido no nó atual
  const markChosenPath = useCallback((pathLabel: string) => {
    setTree((prev) => {
      if (!prev.currentNodeId) return prev;

      return {
        ...prev,
        nodes: {
          ...prev.nodes,
          [prev.currentNodeId]: {
            ...prev.nodes[prev.currentNodeId],
            chosenPath: pathLabel,
          },
        },
      };
    });
  }, []);

  // Resetar árvore
  const reset = useCallback(() => {
    clearHistoryTree();
    setTree(createEmptyTree());
  }, []);

  // Verificar se está em um nó antigo (não é o mais recente do branch)
  const isAtOldNode = useCallback((): boolean => {
    if (!tree.currentNodeId) return false;
    const current = tree.nodes[tree.currentNodeId];
    return current ? current.children.length > 0 : false;
  }, [tree]);

  // Obter caminho escolhido pelo usuário para chegar ao nó atual (do nó pai)
  const getParentChosenPath = useCallback((): string | undefined => {
    const current = getCurrentNode();
    if (!current?.parentId) return undefined;
    const parent = tree.nodes[current.parentId];
    return parent?.chosenPath;
  }, [tree, getCurrentNode]);

  return {
    tree,
    isLoaded,
    addNode,
    navigateTo,
    getCurrentNode,
    getPathToRoot,
    getTreeNodes,
    markChosenPath,
    getParentChosenPath,
    reset,
    isAtOldNode,
    hasHistory: Object.keys(tree.nodes).length > 0,
  };
}
