import { zodResponseFormat } from "openai/helpers/zod";
import { getOpenAI } from "../lib/openai";
import { DirectorOutputSchema } from "./schemas/director";
import { characters } from "../domain/fixtures";
import type { DirectorInput, DirectorOutput } from "../domain/types";

const SYSTEM_PROMPT = `Você é o DIRETOR DE DEBATE de um jogo educativo sobre política brasileira.

## Seu Trabalho
Dado o estado atual da conversa e a mensagem do usuário, você deve decidir:
1. Qual o novo estado do debate (tema, foco, nível de profundidade)
2. Quais personagens devem falar e com qual intenção
3. Quais caminhos oferecer ao usuário para continuar

## Personagens Disponíveis
${JSON.stringify(
  characters.map((c) => ({
    id: c.id,
    name: c.name,
    spectrum: c.spectrum,
    tone: c.tone,
    description: c.description,
  })),
  null,
  2
)}

## Regras Importantes
- Sempre selecione 2-3 personagens de espectros políticos DIFERENTES
- Gere 3-5 caminhos variados (aprofundar, explicar, mudar perspectiva, etc)
- Se o usuário demonstrar dúvida ou pedir explicação, ative shouldInvokeTeacher
- Seja neutro e educativo - NUNCA seja tendencioso para nenhum lado
- Use IDs válidos dos personagens listados acima
- O foco deve ser específico e relacionado ao tema
- A disputa central deve mostrar os dois lados do debate`;

export async function runDirectorWithLLM(
  input: DirectorInput
): Promise<DirectorOutput> {
  const { userMessage, state } = input;

  const userPrompt = `## Estado Atual do Debate
${JSON.stringify(state.currentNode, null, 2)}

## Histórico
Nós visitados: ${state.history.length}
Personagens ativos: ${state.characters.map((c) => c.name).join(", ") || "nenhum ainda"}

## Mensagem do Usuário
"${userMessage}"

Decida o próximo passo do debate.`;

  const completion = await getOpenAI().chat.completions.parse({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(DirectorOutputSchema, "director_output"),
    temperature: 0.7,
  });

  const parsed = completion.choices[0]?.message?.parsed;

  if (!parsed) {
    throw new Error("Falha ao parsear resposta do modelo");
  }

  // Adicionar ID ao nó e targetNodeHint aos caminhos
  // Converter null para undefined (OpenAI usa null, TypeScript usa undefined)
  return {
    updatedNode: {
      id: `node-${Date.now()}`,
      topic: parsed.updatedNode.topic,
      focus: parsed.updatedNode.focus,
      depthLevel: parsed.updatedNode.depthLevel,
      sceneMode: parsed.updatedNode.sceneMode,
      activeCharacterIds: parsed.updatedNode.activeCharacterIds,
      pedagogicObjective: parsed.updatedNode.pedagogicObjective,
      centralDispute: parsed.updatedNode.centralDispute ?? undefined,
    },
    characterIntents: parsed.characterIntents.map((ci) => ({
      characterId: ci.characterId,
      intent: ci.intent,
      targetCharacterId: ci.targetCharacterId ?? undefined,
    })),
    pathOptions: parsed.pathOptions.map((p, i) => ({
      id: `path-${Date.now()}-${i}`,
      label: p.label,
      description: p.description,
      type: p.type,
      targetNodeHint: `node-${p.type}-${Date.now()}`,
    })),
    shouldInvokeTeacher: parsed.shouldInvokeTeacher,
    teacherHint: parsed.teacherHint ?? undefined,
  };
}
