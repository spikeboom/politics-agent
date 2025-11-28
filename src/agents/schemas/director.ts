import { z } from "zod/v3";

export const DirectorOutputSchema = z.object({
  updatedNode: z.object({
    topic: z.string().describe("Tema principal do debate"),
    focus: z.string().describe("Foco específico da discussão atual"),
    depthLevel: z
      .enum(["basico", "intermediario", "avancado"])
      .describe("Nível de profundidade da discussão"),
    sceneMode: z
      .enum(["confronto", "sintese", "explicacao", "exemplos_praticos"])
      .describe("Modo da cena atual"),
    activeCharacterIds: z
      .array(z.string())
      .describe("IDs dos personagens que devem participar"),
    pedagogicObjective: z
      .string()
      .describe("Objetivo pedagógico desta etapa"),
    centralDispute: z
      .string()
      .nullable()
      .describe("Disputa central entre visões opostas"),
  }),
  characterIntents: z
    .array(
      z.object({
        characterId: z.string().describe("ID do personagem"),
        intent: z
          .enum([
            "apresentar_argumento",
            "criticar",
            "conciliar",
            "contextualizar",
            "perguntar",
            "defender",
          ])
          .describe("Intenção do personagem neste turno"),
        targetCharacterId: z
          .string()
          .nullable()
          .describe("ID do personagem alvo (para críticas direcionadas)"),
      })
    )
    .describe("Lista de personagens e suas intenções"),
  pathOptions: z
    .array(
      z.object({
        id: z.string().describe("ID único do caminho"),
        label: z.string().describe("Pergunta ou ação CONCRETA e ESPECÍFICA baseada no que foi discutido (ex: 'E se privatizar a saúde?', 'Como funciona nos EUA?', 'João disse X - por quê?')"),
        description: z.string().describe("Breve contexto do que será explorado"),
        type: z
          .enum([
            "aprofundar",
            "mudar_perspectiva",
            "chamar_personagem",
            "explicacao",
            "resumo",
            "simular_impacto",
          ])
          .describe("Tipo do caminho"),
      })
    )
    .min(6)
    .max(10)
    .describe("6-10 caminhos CONCRETOS baseados nas tensões e perguntas que surgiram no debate"),
  shouldInvokeTeacher: z
    .boolean()
    .describe("Se deve ativar o agente pedagógico"),
  teacherHint: z
    .string()
    .nullable()
    .describe("Dica para o agente pedagógico"),
});

export type DirectorOutputFromSchema = z.infer<typeof DirectorOutputSchema>;

// Schema para modo setup (turno 0 - gera personagens e tema do zero)
export const DirectorSetupOutputSchema = z.object({
  generatedNode: z.object({
    topic: z.string().describe("Tema principal extraído da mensagem do usuário"),
    focus: z.string().describe("Foco específico para iniciar o debate"),
    depthLevel: z
      .enum(["basico", "intermediario", "avancado"])
      .describe("Nível inicial (geralmente 'basico')"),
    sceneMode: z
      .enum(["confronto", "sintese", "explicacao", "exemplos_praticos"])
      .describe("Modo inicial da cena"),
    pedagogicObjective: z
      .string()
      .describe("Objetivo pedagógico inicial"),
    centralDispute: z
      .string()
      .nullable()
      .describe("Disputa central entre visões opostas"),
  }),
  classicCharacters: z
    .array(
      z.object({
        spectrum: z
          .enum([
            "liberal",
            "socialdemocrata",
            "conservador",
            "libertario",
            "progressista",
            "centrista",
          ])
          .describe("Espectro político do personagem"),
        name: z.string().describe("Nome fictício brasileiro ÚNICO"),
        tone: z
          .enum(["moderado", "inflamado", "tecnico", "popular"])
          .describe("Tom de fala"),
        description: z
          .string()
          .describe("Descrição curta do personagem (1-2 frases)"),
        goals: z
          .array(z.string())
          .describe("3 objetivos específicos para este tema"),
      })
    )
    .length(10)
    .describe("EXATAMENTE 10 personagens CLÁSSICOS com espectros políticos tradicionais"),
  crazyCharacters: z
    .array(
      z.object({
        spectrum: z
          .string()
          .describe("Espectro político CRIATIVO e INUSITADO (ex: anarco-monarquista, eco-capitalista-radical, tecnocrata-místico)"),
        name: z.string().describe("Nome fictício brasileiro ÚNICO"),
        tone: z
          .enum(["moderado", "inflamado", "tecnico", "popular"])
          .describe("Tom de fala"),
        description: z
          .string()
          .describe("Descrição curta explicando a combinação inusitada de ideias (1-2 frases)"),
        goals: z
          .array(z.string())
          .describe("3 objetivos específicos que refletem sua visão única"),
      })
    )
    .length(10)
    .describe("EXATAMENTE 10 personagens MALUCOS com combinações criativas e inusitadas de ideologias"),
  initialParticipantIndices: z
    .array(z.number())
    .length(10)
    .describe("Índices dos 10 personagens que devem participar do PRIMEIRO turno (5 clássicos + 5 malucos recomendados)"),
  pathOptions: z
    .array(
      z.object({
        label: z.string().describe("Pergunta ou ação CONCRETA e ESPECÍFICA baseada no que foi discutido (ex: 'E se privatizar a saúde?', 'Como funciona nos EUA?', 'João disse X - por quê?')"),
        description: z.string().describe("Breve contexto do que será explorado"),
        type: z
          .enum([
            "aprofundar",
            "mudar_perspectiva",
            "chamar_personagem",
            "explicacao",
            "resumo",
            "simular_impacto",
          ])
          .describe("Tipo do caminho"),
      })
    )
    .min(6)
    .max(10)
    .describe("6-10 caminhos CONCRETOS baseados nas tensões e perguntas que surgiram no debate"),
  shouldInvokeTeacher: z.boolean(),
  teacherHint: z.string().nullable(),
});

export type DirectorSetupOutputFromSchema = z.infer<typeof DirectorSetupOutputSchema>;
