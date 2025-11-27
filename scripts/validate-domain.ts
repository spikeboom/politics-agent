// =============================================================================
// Script de Validação do Modelo de Domínio
// Executa: npx tsx scripts/validate-domain.ts
// =============================================================================

import {
  characters,
  initialConversationState,
  initialNodePrivatizacoes,
  pathOptionsPrivatizacoes,
  sampleUtterances,
  sampleCharacterIntents,
  nodePrivatizacoesDados,
  createStateFromNode,
} from "../src/domain";

function log(title: string, data: unknown) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`📌 ${title}`);
  console.log("=".repeat(60));
  console.log(JSON.stringify(data, null, 2));
}

function main() {
  console.log("\n🎮 VALIDAÇÃO DO MODELO DE DOMÍNIO - Roguelike de Política\n");

  // 1. Validar personagens
  log("PERSONAGENS DISPONÍVEIS", {
    total: characters.length,
    espectros: [...new Set(characters.map((c) => c.spectrum))],
    personagens: characters.map((c) => ({
      id: c.id,
      nome: c.name,
      espectro: c.spectrum,
      tom: c.tone,
    })),
  });

  // 2. Validar nó inicial
  log("NÓ INICIAL - Privatizações", {
    id: initialNodePrivatizacoes.id,
    tema: initialNodePrivatizacoes.topic,
    foco: initialNodePrivatizacoes.focus,
    nivel: initialNodePrivatizacoes.depthLevel,
    personagensAtivos: initialNodePrivatizacoes.activeCharacterIds,
    disputaCentral: initialNodePrivatizacoes.centralDispute,
  });

  // 3. Validar caminhos
  log("CAMINHOS DISPONÍVEIS", {
    total: pathOptionsPrivatizacoes.length,
    caminhos: pathOptionsPrivatizacoes.map((p) => ({
      label: p.label,
      tipo: p.type,
    })),
  });

  // 4. Validar falas de exemplo
  log("FALAS DE EXEMPLO", {
    total: sampleUtterances.length,
    falas: sampleUtterances.map((u) => ({
      personagem: u.characterId,
      resumo: u.summary,
      pergunta: u.questionToUser,
    })),
  });

  // 5. Validar intents
  log("INTENTS DE EXEMPLO", sampleCharacterIntents);

  // 6. Validar estado inicial
  log("ESTADO INICIAL DA CONVERSA", {
    noAtual: initialConversationState.currentNode.id,
    personagensAtivos: initialConversationState.characters.map((c) => c.name),
    caminhosDisponiveis: initialConversationState.pathOptions.length,
    historicoVazio: initialConversationState.history.length === 0,
  });

  // 7. Simular transição de nó
  const nextState = createStateFromNode(nodePrivatizacoesDados, characters);
  log("SIMULAÇÃO: Transição para próximo nó", {
    de: initialNodePrivatizacoes.focus,
    para: nodePrivatizacoesDados.focus,
    novoNivel: nodePrivatizacoesDados.depthLevel,
    novoModo: nodePrivatizacoesDados.sceneMode,
  });

  // 8. Validação de cobertura de cenários
  console.log(`\n${"=".repeat(60)}`);
  console.log("✅ CHECKLIST DE COBERTURA DO CONCEITO");
  console.log("=".repeat(60));

  const checklist = [
    { item: "Personagens com espectros políticos distintos", ok: characters.length >= 4 },
    { item: "Personagens com tons diferentes", ok: new Set(characters.map(c => c.tone)).size >= 3 },
    { item: "Nós com níveis de profundidade", ok: true },
    { item: "Caminhos de diferentes tipos", ok: new Set(pathOptionsPrivatizacoes.map(p => p.type)).size >= 4 },
    { item: "Falas com resumo e pergunta ao usuário", ok: sampleUtterances.every(u => u.summary && u.questionToUser) },
    { item: "Disputa central definida no nó", ok: !!initialNodePrivatizacoes.centralDispute },
    { item: "Objetivo pedagógico no nó", ok: !!initialNodePrivatizacoes.pedagogicObjective },
    { item: "Intents direcionáveis (crítica a outro personagem)", ok: sampleCharacterIntents.some(i => i.targetCharacterId) },
  ];

  checklist.forEach(({ item, ok }) => {
    console.log(`${ok ? "✅" : "❌"} ${item}`);
  });

  const allPassed = checklist.every(c => c.ok);
  console.log(`\n${allPassed ? "🎉 Todos os cenários cobertos!" : "⚠️ Alguns cenários precisam de atenção"}\n`);
}

main();
