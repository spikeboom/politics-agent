---
criado: 2025-11-27T18:50:00-03:00
concluido: 2025-11-27T19:00:00-03:00
bloco: 4
status: concluido
---

# Plano: Agentes-Personagem (Bloco 4)

## Objetivo
Cada personagem falar com estilo próprio, gerando mini-discursos via GPT.

## Arquivos a Criar

| Arquivo | Função |
|---------|--------|
| `src/agents/schemas/character.ts` | Schema Zod para saída |
| `src/agents/character-llm.ts` | `runCharacterWithLLM` + `runCharactersForTurn` |
| `scripts/character-llm-demo.ts` | Script de teste |

## Schema de Saída

```typescript
CharacterTurnOutput {
  miniSpeech: string;    // 3-7 linhas de discurso
  summary: string;       // Resumo em 2 frases
  keywords: string[];    // Palavras-chave
  questionToUser: string; // Pergunta para reflexão
}
```

## Implementação

1. Schema Zod com `.nullable()` onde necessário
2. `runCharacterWithLLM(input)` - gera fala de 1 personagem
3. `runCharactersForTurn(state, intents)` - roda múltiplos em paralelo com `Promise.all`
4. System prompt com: ideologia, tom, objetivo, tema atual
