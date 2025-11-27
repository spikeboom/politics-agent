// =============================================================================
// TESTES - Agente Diretor de Debate
// Executa: npx vitest run src/agents/director.test.ts
// =============================================================================

import { describe, it, expect } from "vitest";
import { runDirector, applyPathChoice } from "./director";
import { initialConversationState } from "../domain/fixtures";
import type { DirectorInput, ConversationState } from "../domain/types";

describe("runDirector", () => {
  describe("Detecção de Tópico", () => {
    it("deve detectar tópico de privatização", () => {
      const input: DirectorInput = {
        userMessage: "Quero entender sobre privatização de estatais",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.updatedNode.topic).toContain("privatiza");
    });

    it("deve detectar tópico de impostos", () => {
      const input: DirectorInput = {
        userMessage: "Por que a carga tributária é tão alta?",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.updatedNode.topic.toLowerCase()).toMatch(
        /imposto|tribut|fiscal/
      );
    });

    it("deve manter tópico atual se não detectar novo", () => {
      const input: DirectorInput = {
        userMessage: "Concordo com isso",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.updatedNode.topic).toBe(
        initialConversationState.currentNode.topic
      );
    });
  });

  describe("Seleção de Personagens", () => {
    it("deve selecionar pelo menos 2 personagens", () => {
      const input: DirectorInput = {
        userMessage: "Fale sobre privatização",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.characterIntents.length).toBeGreaterThanOrEqual(2);
    });

    it("deve selecionar personagens de espectros diferentes", () => {
      const input: DirectorInput = {
        userMessage: "Quero debate sobre impostos",
        state: initialConversationState,
      };

      const output = runDirector(input);
      const characterIds = output.characterIntents.map((i) => i.characterId);

      // Verificar que não há IDs duplicados (diversidade)
      const uniqueIds = new Set(characterIds);
      expect(uniqueIds.size).toBe(characterIds.length);
    });
  });

  describe("Geração de Intents", () => {
    it("no primeiro turno, todos devem apresentar argumento", () => {
      const emptyState: ConversationState = {
        ...initialConversationState,
        history: [],
        utterances: [],
      };

      const input: DirectorInput = {
        userMessage: "Vamos falar de privatização",
        state: emptyState,
      };

      const output = runDirector(input);

      output.characterIntents.forEach((intent) => {
        expect(intent.intent).toBe("apresentar_argumento");
      });
    });

    it("em turnos seguintes, deve haver críticas direcionadas", () => {
      const stateWithHistory: ConversationState = {
        ...initialConversationState,
        history: [initialConversationState.currentNode],
        utterances: [
          {
            characterId: "liberal-moderado",
            miniSpeech: "Teste",
            summary: "Teste",
            keywords: [],
            questionToUser: "Teste?",
          },
        ],
      };

      const input: DirectorInput = {
        userMessage: "Continue o debate",
        state: stateWithHistory,
      };

      const output = runDirector(input);

      const hasCriticism = output.characterIntents.some(
        (i) => i.intent === "criticar" && i.targetCharacterId
      );
      expect(hasCriticism).toBe(true);
    });
  });

  describe("Geração de Caminhos", () => {
    it("deve gerar pelo menos 3 caminhos", () => {
      const input: DirectorInput = {
        userMessage: "Fale sobre economia",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.pathOptions.length).toBeGreaterThanOrEqual(3);
    });

    it("deve incluir caminho de aprofundar", () => {
      const input: DirectorInput = {
        userMessage: "Debate sobre saúde",
        state: initialConversationState,
      };

      const output = runDirector(input);

      const hasAprofundar = output.pathOptions.some(
        (p) => p.type === "aprofundar"
      );
      expect(hasAprofundar).toBe(true);
    });

    it("deve incluir caminho de explicação", () => {
      const input: DirectorInput = {
        userMessage: "Fale sobre impostos",
        state: initialConversationState,
      };

      const output = runDirector(input);

      const hasExplicacao = output.pathOptions.some(
        (p) => p.type === "explicacao"
      );
      expect(hasExplicacao).toBe(true);
    });

    it("deve incluir caminho de resumo", () => {
      const input: DirectorInput = {
        userMessage: "Continue",
        state: initialConversationState,
      };

      const output = runDirector(input);

      const hasResumo = output.pathOptions.some((p) => p.type === "resumo");
      expect(hasResumo).toBe(true);
    });
  });

  describe("Invocação do Professor", () => {
    it("deve invocar professor quando usuário não entende", () => {
      const input: DirectorInput = {
        userMessage: "Não entendi o que significa isso",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.shouldInvokeTeacher).toBe(true);
      expect(output.teacherHint).toBeDefined();
    });

    it("deve invocar professor quando usuário pede explicação", () => {
      const input: DirectorInput = {
        userMessage: "Explica melhor esse conceito",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.shouldInvokeTeacher).toBe(true);
    });

    it("não deve invocar professor em mensagem normal", () => {
      const input: DirectorInput = {
        userMessage: "Concordo com o ponto do Eduardo",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.shouldInvokeTeacher).toBe(false);
    });
  });

  describe("Ajuste de Profundidade", () => {
    it("deve aumentar profundidade quando usuário quer mais detalhes", () => {
      const input: DirectorInput = {
        userMessage: "Quero mais detalhes sobre isso",
        state: initialConversationState,
      };

      const output = runDirector(input);

      expect(output.updatedNode.depthLevel).not.toBe("basico");
    });

    it("deve simplificar quando usuário pede", () => {
      const advancedState: ConversationState = {
        ...initialConversationState,
        currentNode: {
          ...initialConversationState.currentNode,
          depthLevel: "avancado",
        },
      };

      const input: DirectorInput = {
        userMessage: "Pode simplificar? Não entendi",
        state: advancedState,
      };

      const output = runDirector(input);

      expect(output.updatedNode.depthLevel).toBe("basico");
    });
  });
});

describe("applyPathChoice", () => {
  it("deve adicionar nó atual ao histórico", () => {
    const state = initialConversationState;
    const pathId = state.pathOptions[0].id;

    const newState = applyPathChoice(state, pathId);

    expect(newState.history).toContain(state.currentNode);
  });

  it("deve atualizar o nó atual com base no caminho", () => {
    const state = initialConversationState;
    const explicacaoPath = state.pathOptions.find(
      (p) => p.type === "explicacao"
    );

    if (explicacaoPath) {
      const newState = applyPathChoice(state, explicacaoPath.id);

      expect(newState.currentNode.sceneMode).toBe("explicacao");
    }
  });

  it("deve limpar pathOptions após escolha", () => {
    const state = initialConversationState;
    const pathId = state.pathOptions[0].id;

    const newState = applyPathChoice(state, pathId);

    expect(newState.pathOptions).toHaveLength(0);
  });

  it("deve retornar estado inalterado se pathId não existe", () => {
    const state = initialConversationState;

    const newState = applyPathChoice(state, "path-inexistente");

    expect(newState).toEqual(state);
  });
});
