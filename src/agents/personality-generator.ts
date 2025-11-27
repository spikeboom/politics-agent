import { zodResponseFormat } from "openai/helpers/zod";
import { getOpenAI } from "../lib/openai";
import { PersonalityGeneratorOutputSchema } from "./schemas/personality";
import type { PoliticalPersonality } from "../domain/personalities";

const SYSTEM_PROMPT = `Você é um criador de arquétipos políticos inusitados para um jogo de debate brasileiro.

Crie personalidades políticas ABSTRATAS e CRIATIVAS que:
- Combinam ideias de espectros diferentes de forma inesperada
- Têm contradições internas interessantes
- Seriam divertidas e educativas em um debate
- NÃO são os tipos clássicos (liberal, conservador, socialdemocrata, etc)
- São relevantes para o contexto político brasileiro

## Exemplos de Combinações (NÃO USE ESSES, crie novos):
- "Anarco-monarquista" (quer abolir estado mas ter rei simbólico)
- "Eco-capitalista radical" (mercado livre + multa pesada pra poluidor)
- "Tecnocrata místico" (decisões baseadas em dados + astrologia)
- "Conservador psicodélico" (tradição + expansão de consciência)
- "Socialista de mercado" (propriedade coletiva + competição livre)

## Regras
- Cada personalidade deve ter posições políticas coerentes (mesmo que inusitadas)
- O ID deve ser em kebab-case (ex: eco-anarquista)
- Keywords devem refletir os temas que essa personalidade abordaria
- Seja criativo mas mantenha relevância política`;

const USER_PROMPT = `Crie 5 personalidades políticas únicas e criativas.

Lembre-se:
- Devem funcionar bem em debates sobre temas brasileiros
- Cada uma deve ter uma visão de mundo coerente (mesmo que incomum)
- Variar os tons entre moderado, inflamado, técnico e popular
- Evitar clichês - seja original`;

/**
 * Gera personalidades políticas "malucas" para uma sessão
 * Chamado uma vez antes do primeiro turno
 */
export async function generateCrazyPersonalities(): Promise<
  PoliticalPersonality[]
> {
  const completion = await getOpenAI().chat.completions.parse({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: USER_PROMPT },
    ],
    response_format: zodResponseFormat(
      PersonalityGeneratorOutputSchema,
      "personality_generator"
    ),
    temperature: 0.9, // Alta temperatura para criatividade
  });

  const parsed = completion.choices[0]?.message?.parsed;

  if (!parsed) {
    throw new Error("Falha ao gerar personalidades");
  }

  // Converter para formato PoliticalPersonality
  return parsed.personalities.map((p) => ({
    id: p.id,
    label: p.label,
    description: p.description,
    coreBelief: p.coreBelief,
    defaultTone: p.defaultTone,
    isClassic: false, // Todas geradas são "malucas"
    keywords: p.keywords,
  }));
}
