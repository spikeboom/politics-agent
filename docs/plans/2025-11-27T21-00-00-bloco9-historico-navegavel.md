---
criado: 2025-11-27T21:00:00-03:00
bloco: 9
status: concluido
---

# Plano: Histórico Navegável com Branches (Bloco 9)

## Objetivo
Permitir voltar a qualquer ponto do debate e criar novos caminhos (branches), estilo roguelike.

## Estrutura de Dados

### Antes (linear)
```
[Turno 1] → [Turno 2] → [Turno 3] → [Turno 4]
```

### Depois (árvore)
```
[Turno 1] → [Turno 2] → [Turno 3] → [Turno 4]
                 │
                 └──→ [Turno 3b] → [Turno 4b]  (branch)
```

## Tipos

```typescript
interface HistoryNode {
  id: string;
  parentId: string | null;
  turnNumber: number;
  branchName?: string;  // "main", "branch-1", etc.

  // Dados do turno
  node: DebateNode;
  utterances: Utterance[];
  userMessage: string;
  chosenPath?: string;
  timestamp: Date;

  // Estado completo (para restaurar)
  state: ConversationState;
}

interface HistoryTree {
  nodes: Map<string, HistoryNode>;
  currentNodeId: string | null;
  rootId: string | null;
}
```

## Fluxo

```
┌─────────────────────────────────────────────────────────────┐
│                    FLOW HISTORY (sidebar)                    │
│                                                              │
│   ● Turno 1 - Reforma Tributária          [atual]           │
│   │                                                          │
│   ├──● Turno 2 - Impacto na classe média                    │
│   │  │                                                       │
│   │  ├──● Turno 3 - Dados econômicos      ← click aqui      │
│   │  │  │                                                    │
│   │  │  └──○ Turno 4 - Comparação internacional             │
│   │  │                                                       │
│   │  └──○ Turno 3b - Visão conservadora   [branch]          │
│   │                                                          │
│   └──○ Turno 2b - Outro caminho           [branch]          │
│                                                              │
│   ● = caminho atual                                          │
│   ○ = outros caminhos                                        │
│                                                              │
│   [Click em qualquer nó para voltar]                        │
│   [Nova resposta a partir de nó antigo = cria branch]       │
└─────────────────────────────────────────────────────────────┘
```

## Implementação

### Passo 1: Tipos
- `HistoryNode` e `HistoryTree` em types.ts

### Passo 2: Hook useHistoryTree
- Gerencia a árvore de histórico
- `addNode()` - adiciona novo nó
- `navigateTo(nodeId)` - volta para um nó
- `getCurrentPath()` - retorna caminho até nó atual
- `getBranches()` - retorna todos os branches

### Passo 3: FlowHistory visual
- Renderiza árvore com indentação
- Nós clicáveis
- Indicador de posição atual
- Cor diferente para branches

### Passo 4: Integração com página
- Ao clicar em nó antigo: restaura estado
- Ao enviar mensagem de nó antigo: cria branch
- Salva em localStorage automaticamente

## Arquivos

| Arquivo | Mudança |
|---------|---------|
| `src/domain/types.ts` | Novos tipos HistoryNode, HistoryTree |
| `src/hooks/useHistoryTree.ts` | Novo hook |
| `src/app/components/FlowHistory.tsx` | Reescrever para árvore |
| `src/app/page.tsx` | Usar hook, navegação |
| `src/lib/storage.ts` | Persistência localStorage |
