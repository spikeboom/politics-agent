import { z } from "zod/v3";

/**
 * Schema para geração de personalidades políticas "malucas"
 * Usado pelo PersonalityGenerator para criar arquétipos únicos por sessão
 */
export const PersonalityGeneratorOutputSchema = z.object({
  personalities: z
    .array(
      z.object({
        id: z
          .string()
          .describe("Identificador único em kebab-case (ex: anarco-monarquista)"),
        label: z.string().describe("Nome do arquétipo político"),
        description: z
          .string()
          .describe("1-2 frases explicando a posição política"),
        coreBelief: z.string().describe("Crença central em 1 frase"),
        defaultTone: z
          .enum(["moderado", "inflamado", "tecnico", "popular"])
          .describe("Tom padrão de fala"),
        keywords: z
          .array(z.string())
          .min(3)
          .max(5)
          .describe("3-5 palavras-chave típicas dessa posição"),
      })
    )
    .min(4)
    .max(6)
    .describe("4-6 personalidades políticas criativas"),
});

export type PersonalityGeneratorOutput = z.infer<
  typeof PersonalityGeneratorOutputSchema
>;
