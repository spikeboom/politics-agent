---
criado: 2025-11-27T21:30:00-03:00
bloco: 10
status: concluido
---

# Plano: Contexto entre Turnos + Pool de Personalidades (Bloco 10)

## Problemas Atuais

1. **Personagens "esquecem"** o que foi dito no turno anterior
2. **Caminho escolhido** não influencia claramente as falas
3. **Personalidades repetitivas** - sempre os mesmos tipos e nomes
4. **Diretor e Personagens desconectados** - personagens não sabem o contexto

---

## Solução: Arquitetura Melhorada

### Fluxo Atual (problemático)

```
Usuário escolhe caminho
        │
        ▼
Director (sem contexto do que foi dito)
        │
        ▼
Personagens (isolados, sem saber do outro)
```

### Fluxo Novo

```
Usuário escolhe caminho
        │
        ▼
┌─────────────────────────────────────┐
│  MONTA CONTEXTO                     │
│  - Resumos dos últimos 3 turnos     │
│  - Caminho escolhido                │
│  - Foco atual                       │
└─────────────────────────────────────┘
        │
        ▼
Director (recebe contexto completo)
        │
        ├── Define: quem fala, com qual intent
        │
        ▼
┌─────────────────────────────────────┐
│  PERSONAGENS (em paralelo)          │
│  - Recebem contexto do debate       │
│  - Sabem o que outros disseram      │
│  - Sabem o caminho escolhido        │
└─────────────────────────────────────┘
```

---

## 1. Contexto entre Turnos

### Estrutura do Contexto

```typescript
interface TurnContext {
  // Resumo dos últimos turnos
  recentSummaries: Array<{
    turnNumber: number;
    summaries: Array<{
      characterName: string;
      spectrum: string;
      summary: string;  // já temos isso em utterance.summary
    }>;
  }>;

  // Caminho que o usuário escolheu (se houver)
  chosenPath?: {
    label: string;
    type: string;
  };

  // Foco atual
  currentFocus: string;
  currentDispute?: string;
}
```

### Função buildContext

```typescript
function buildContext(
  history: HistoryNode[],
  chosenPath?: PathOption,
  maxTurns: number = 3
): string {
  // Pega últimos N turnos
  // Monta string com resumos
  // Inclui caminho escolhido
  // Retorna contexto formatado para prompt
}
```

---

## 2. Pool de Personalidades Políticas

### Clássicas (6)

| ID | Nome | Descrição | Tom típico |
|----|------|-----------|------------|
| liberal | Liberal Clássico | Defende livre mercado, estado mínimo, liberdades individuais | tecnico |
| socialdemocrata | Social-Democrata | Economia mista, bem-estar social, regulação moderada | moderado |
| conservador | Conservador | Tradição, família, mudanças graduais, ordem social | popular |
| libertario | Libertário | Liberdade máxima, contra intervenção estatal em tudo | inflamado |
| progressista | Progressista | Mudanças estruturais, justiça social, igualdade | inflamado |
| centrista | Centrista | Pragmatismo, consenso, soluções técnicas | moderado |

### Malucas/Abstratas (GERADAS DINAMICAMENTE)

**Não são hardcoded!** São geradas uma vez por sessão, antes do primeiro turno.

```
┌─────────────────────────────────────────────────────────────┐
│                 FLUXO DE GERAÇÃO                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Sessão inicia (sem histórico)                              │
│           │                                                 │
│           ▼                                                 │
│  ┌─────────────────────────────────┐                        │
│  │  Personality Generator Agent    │  ← 1 chamada LLM       │
│  │                                 │                        │
│  │  Input: seed aleatório          │                        │
│  │  Output: 4-6 personalidades     │                        │
│  │          malucas/abstratas      │                        │
│  └─────────────────────────────────┘                        │
│           │                                                 │
│           ▼                                                 │
│  Pool da sessão = 6 clássicas + malucas geradas             │
│           │                                                 │
│           ▼                                                 │
│  Salva no localStorage (persiste na sessão)                 │
│           │                                                 │
│           ▼                                                 │
│  Usuário envia primeira mensagem                            │
│           │                                                 │
│           ▼                                                 │
│  Setup seleciona 2-4 do pool                                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Prompt do Personality Generator

```
Você é um criador de arquétipos políticos inusitados.

Crie 5 personalidades políticas ABSTRATAS e CRIATIVAS que:
- Combinam ideias de espectros diferentes de forma inesperada
- Têm contradições internas interessantes
- Seriam divertidas em um debate
- NÃO são os tipos clássicos (liberal, conservador, etc)

Exemplos de combinações (NÃO USE ESSES, crie novos):
- "Anarco-monarquista" (quer abolir estado mas ter rei simbólico)
- "Eco-capitalista radical" (mercado livre + multa pesada pra poluidor)
- "Tecnocrata místico" (dados + astrologia)

Para cada personalidade, forneça:
- id: identificador único (kebab-case)
- label: nome do arquétipo
- description: 1-2 frases explicando a posição
- coreBelief: crença central em 1 frase
- defaultTone: moderado | inflamado | tecnico | popular
- keywords: 3-5 palavras-chave
```

### Schema do Generator

```typescript
const PersonalityGeneratorSchema = z.object({
  personalities: z.array(z.object({
    id: z.string(),
    label: z.string(),
    description: z.string(),
    coreBelief: z.string(),
    defaultTone: z.enum(["moderado", "inflamado", "tecnico", "popular"]),
    keywords: z.array(z.string()),
  })).min(4).max(6),
});
```

### Estrutura do Pool

```typescript
interface PoliticalPersonality {
  id: string;
  label: string;
  description: string;
  coreBelief: string;  // crença central em 1 frase
  defaultTone: Tone;
  isClassic: boolean;  // true = clássica, false = maluca
  compatibleWith: string[];  // IDs de espectros que combinam pra debate
  keywords: string[];  // palavras-chave típicas
}

const PERSONALITY_POOL: PoliticalPersonality[] = [
  // ... todas as personalidades
];
```

---

## 3. Seleção de Personalidades no Setup

### Regras de Seleção

```
NO SETUP:
  1. Sempre incluir pelo menos 1 clássica
  2. Chance de incluir 1 maluca (50%?)
  3. Garantir que sejam opostas/complementares
  4. Total: 2-4 personagens

EXEMPLO:
  Tema: "Reforma Tributária"

  Sorteio:
    - 1 clássica: socialdemocrata
    - 1 clássica oposta: liberal
    - 1 maluca: georgista (relevante pro tema!)
```

### Função selectPersonalities

```typescript
function selectPersonalities(
  topic: string,
  count: number = 3
): PoliticalPersonality[] {
  // 1. Filtrar por relevância ao tema (keywords)
  // 2. Garantir pelo menos 1 clássica
  // 3. Garantir diversidade de posições
  // 4. Chance de incluir maluca
  // 5. Retornar seleção
}
```

---

## 4. Ajustes nos Prompts

### Director - Incluir Contexto

```diff
  const userPrompt = `
+ ## Contexto do Debate
+ ${context}
+
+ ## Caminho Escolhido pelo Usuário
+ ${chosenPath ? `O usuário quer: "${chosenPath.label}"` : "Primeira mensagem"}
+
  ## Estado Atual
  ${JSON.stringify(state.currentNode)}

  ## Mensagem do Usuário
  "${userMessage}"
  `;
```

### Personagens - Incluir Contexto

```diff
  const userPrompt = `
+ ## O que foi dito antes
+ ${context}
+
+ ## Direção do debate
+ ${chosenPath ? `Usuário quer explorar: "${chosenPath.label}"` : ""}
+
  ## Contexto do Debate
  Tema: ${state.currentNode.topic}
  Foco atual: ${state.currentNode.focus}

  ## Sua Tarefa
  ${intentDescription}
  `;
```

---

## Arquivos a Criar/Modificar

| Arquivo | Mudança |
|---------|---------|
| `src/domain/personalities.ts` | **NOVO** - Personalidades clássicas fixas |
| `src/agents/personality-generator.ts` | **NOVO** - Gera personalidades malucas |
| `src/agents/schemas/personality.ts` | **NOVO** - Schema do generator |
| `src/lib/context.ts` | **NOVO** - Função buildContext |
| `src/lib/storage.ts` | Adicionar save/load do pool de personalidades |
| `src/hooks/usePersonalityPool.ts` | **NOVO** - Hook para gerenciar pool |
| `src/agents/director-llm.ts` | Incluir contexto + receber pool |
| `src/agents/character-llm.ts` | Incluir contexto no prompt |
| `src/agents/schemas/director.ts` | Remover "ex:" dos nomes |
| `src/app/api/debate/turn/route.ts` | Passar contexto para agentes |
| `src/app/api/personalities/generate/route.ts` | **NOVO** - Endpoint gerar personalidades |
| `src/app/page.tsx` | Integrar pool + mostrar personalidades disponíveis |

---

## Ordem de Implementação

1. **Criar personalidades clássicas** (`personalities.ts`)
2. **Criar schema do generator** (`schemas/personality.ts`)
3. **Criar personality generator** (`personality-generator.ts`)
4. **Criar endpoint de geração** (`api/personalities/generate`)
5. **Atualizar storage** (salvar/carregar pool)
6. **Criar hook usePersonalityPool** (gerencia pool no frontend)
7. **Criar função de contexto** (`context.ts`)
8. **Atualizar schema Director** (remover "ex:" dos nomes)
9. **Atualizar Director** (receber contexto + pool)
10. **Atualizar Personagens** (receber contexto)
11. **Integrar na API de turno** (montar contexto)
12. **Integrar no frontend** (gerar pool ao iniciar)
13. **Testar fluxo completo**
