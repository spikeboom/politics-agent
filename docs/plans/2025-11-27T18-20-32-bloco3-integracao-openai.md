---
criado: 2025-11-27T18:20:32-03:00
concluido: 2025-11-27T18:45:00-03:00
bloco: 3
status: concluido
---

# Plano: Integração OpenAI SDK com Structured Outputs (Bloco 3)

## Objetivo
Conectar o GPT-4o-mini como "cérebro" do Diretor de Debate usando o SDK oficial da OpenAI com **Structured Outputs** para garantir respostas em JSON válido.

## Pesquisa Realizada

### Descobertas Principais

1. **Structured Outputs > JSON Mode**
   - JSON Mode: gera JSON válido, mas NÃO garante aderência ao schema
   - Structured Outputs: garante 100% de conformidade com o schema Zod
   - Modelos suportados: `gpt-4o-mini`, `gpt-4o-2024-08-06`

2. **SDK oficial `openai` + Zod**
   - Método: `client.beta.chat.completions.parse()`
   - Helper: `zodResponseFormat(ZodSchema, "nome")`
   - Retorna objeto tipado automaticamente

## Arquitetura Proposta

```
src/
├── lib/
│   └── openai.ts           # Cliente OpenAI singleton
├── agents/
│   ├── director.ts         # runDirector existente (lógica fallback)
│   ├── director-llm.ts     # NOVO: runDirectorWithLLM
│   └── schemas/
│       └── director.ts     # Schemas Zod para Director
```

## Implementação

### 1. Instalar dependências
```bash
npm install openai zod
```

### 2. Criar cliente OpenAI (`src/lib/openai.ts`)
```typescript
import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
```

### 3. Criar schemas Zod (`src/agents/schemas/director.ts`)
```typescript
import { z } from "zod";

export const DirectorOutputSchema = z.object({
  updatedNode: z.object({
    topic: z.string(),
    focus: z.string(),
    depthLevel: z.enum(["basico", "intermediario", "avancado"]),
    sceneMode: z.enum(["confronto", "sintese", "explicacao", "exemplos_praticos"]),
    activeCharacterIds: z.array(z.string()),
    pedagogicObjective: z.string(),
    centralDispute: z.string().optional(),
  }),
  characterIntents: z.array(z.object({
    characterId: z.string(),
    intent: z.enum(["apresentar_argumento", "criticar", "conciliar", "contextualizar", "perguntar", "defender"]),
    targetCharacterId: z.string().optional(),
  })),
  pathOptions: z.array(z.object({
    id: z.string(),
    label: z.string(),
    description: z.string(),
    type: z.enum(["aprofundar", "mudar_perspectiva", "chamar_personagem", "explicacao", "resumo", "simular_impacto"]),
  })),
  shouldInvokeTeacher: z.boolean(),
  teacherHint: z.string().optional(),
});
```

### 4. Criar `runDirectorWithLLM` (`src/agents/director-llm.ts`)
```typescript
import { openai } from "../lib/openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { DirectorOutputSchema } from "./schemas/director";
import type { DirectorInput, DirectorOutput } from "../domain/types";
import { characters } from "../domain/fixtures";

const SYSTEM_PROMPT = `Você é o DIRETOR DE DEBATE...`;

export async function runDirectorWithLLM(input: DirectorInput): Promise<DirectorOutput> {
  const completion = await openai.beta.chat.completions.parse({
    model: "gpt-4o-mini",
    messages: [...],
    response_format: zodResponseFormat(DirectorOutputSchema, "director_output"),
  });

  return completion.choices[0]?.message?.parsed;
}
```

### 5. Criar arquivo `.env.local`
```
OPENAI_API_KEY=sk-proj-...
```

### 6. Script de teste (`scripts/director-llm-demo.ts`)

## Arquivos a Criar/Modificar

| Arquivo | Ação |
|---------|------|
| `src/lib/openai.ts` | Criar |
| `src/agents/schemas/director.ts` | Criar |
| `src/agents/director-llm.ts` | Criar |
| `.env.local` | Criar |
| `.gitignore` | Adicionar `.env.local` |
| `scripts/director-llm-demo.ts` | Criar |
| `package.json` | Adicionar `openai` e `zod` |

## Modelo Escolhido

**`gpt-4o-mini`** - Mais barato (~$0.15/1M tokens), rápido, suporta Structured Outputs.

## Fontes

- [OpenAI Node.js SDK](https://github.com/openai/openai-node)
- [Structured Outputs Guide](https://platform.openai.com/docs/guides/structured-outputs)
- [Introducing Structured Outputs](https://openai.com/index/introducing-structured-outputs-in-the-api/)
- [Zod + zodResponseFormat Tutorial](https://hooshmand.net/zod-zodresponseformat-structured-outputs-openai/)
