// =============================================================================
// CLI Playground - Loop interativo de conversa política
// Executa: npx tsx scripts/playground.ts
// =============================================================================

import * as dotenv from "dotenv";
import * as path from "path";
import * as readline from "readline";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { runDirectorWithLLM } from "../src/agents/director-llm";
import { runCharactersForTurn } from "../src/agents/character-llm";
import {
  initialConversationState,
  characters,
  initialNodePrivatizacoes,
} from "../src/domain";
import type { ConversationState } from "../src/domain/types";

const COLORS = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
  red: "\x1b[31m",
  white: "\x1b[37m",
};

let conversationState: ConversationState = { ...initialConversationState };
let turnCount = 0;

function clearScreen() {
  console.clear();
}

function header(title: string) {
  console.log(
    `\n${COLORS.bright}${COLORS.cyan}${"═".repeat(70)}${COLORS.reset}`
  );
  console.log(`${COLORS.bright}${COLORS.cyan}  ${title}${COLORS.reset}`);
  console.log(
    `${COLORS.bright}${COLORS.cyan}${"═".repeat(70)}${COLORS.reset}\n`
  );
}

function wrapText(text: string, maxLen: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).trim().length <= maxLen) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function speechBubble(
  name: string,
  spectrum: string,
  speech: string,
  question: string
) {
  console.log(`${COLORS.green}┌${"─".repeat(68)}┐${COLORS.reset}`);
  console.log(
    `${COLORS.green}│${COLORS.reset} ${COLORS.bright}${name}${COLORS.reset} ${COLORS.dim}(${spectrum})${COLORS.reset}`
  );
  console.log(`${COLORS.green}├${"─".repeat(68)}┤${COLORS.reset}`);

  const lines = speech.split("\n");
  lines.forEach((line) => {
    const wrapped = wrapText(line, 66);
    wrapped.forEach((w) => {
      console.log(
        `${COLORS.green}│${COLORS.reset} ${w.padEnd(67)}${COLORS.green}│${COLORS.reset}`
      );
    });
  });

  console.log(`${COLORS.green}├${"─".repeat(68)}┤${COLORS.reset}`);
  console.log(
    `${COLORS.green}│${COLORS.reset} ${COLORS.yellow}? ${question.substring(0, 64)}${COLORS.reset}`
  );
  console.log(`${COLORS.green}└${"─".repeat(68)}┘${COLORS.reset}\n`);
}

function showStatus() {
  header("STATUS DA CONVERSA");
  console.log(`${COLORS.yellow}Turno:${COLORS.reset} ${turnCount}`);
  console.log(
    `${COLORS.yellow}Tema:${COLORS.reset} ${conversationState.currentNode.topic}`
  );
  console.log(
    `${COLORS.yellow}Foco:${COLORS.reset} ${conversationState.currentNode.focus}`
  );
  console.log(
    `${COLORS.yellow}Nivel:${COLORS.reset} ${conversationState.currentNode.depthLevel}`
  );
  console.log(
    `${COLORS.yellow}Modo:${COLORS.reset} ${conversationState.currentNode.sceneMode}`
  );
  if (conversationState.currentNode.centralDispute) {
    console.log(
      `${COLORS.yellow}Disputa:${COLORS.reset} ${conversationState.currentNode.centralDispute}`
    );
  }
  console.log(
    `\n${COLORS.dim}Personagens ativos: ${conversationState.currentNode.activeCharacterIds.join(", ")}${COLORS.reset}\n`
  );
}

function showHelp() {
  header("COMANDOS");
  console.log(`  ${COLORS.cyan}/status${COLORS.reset}  - Mostra estado atual`);
  console.log(`  ${COLORS.cyan}/reset${COLORS.reset}   - Reinicia conversa`);
  console.log(`  ${COLORS.cyan}/ajuda${COLORS.reset}   - Mostra esta ajuda`);
  console.log(`  ${COLORS.cyan}/sair${COLORS.reset}    - Encerra o programa\n`);
}

function resetConversation() {
  conversationState = {
    ...initialConversationState,
    currentNode: { ...initialNodePrivatizacoes },
  };
  turnCount = 0;
  console.log(`\n${COLORS.green}Conversa reiniciada!${COLORS.reset}\n`);
}

async function processTurn(userMessage: string) {
  turnCount++;

  console.log(`\n${COLORS.dim}Processando...${COLORS.reset}`);

  try {
    // Fase 1: Diretor
    const startDirector = Date.now();
    const directorOutput = await runDirectorWithLLM({
      userMessage,
      state: conversationState,
    });
    console.log(
      `${COLORS.dim}Diretor: ${Date.now() - startDirector}ms${COLORS.reset}`
    );

    const dirOutput = directorOutput.output;

    // Atualiza estado
    conversationState = {
      ...conversationState,
      currentNode: dirOutput.updatedNode,
    };

    // Fase 2: Personagens em paralelo
    const startChars = Date.now();
    const charactersResult = await runCharactersForTurn(
      conversationState,
      dirOutput.characterIntents,
      characters
    );
    console.log(
      `${COLORS.dim}Personagens: ${Date.now() - startChars}ms${COLORS.reset}`
    );

    // Exibe debate
    header(`TURNO ${turnCount} - ${conversationState.currentNode.focus}`);

    for (const utterance of charactersResult.utterances) {
      const char = characters.find((c) => c.id === utterance.characterId);
      if (char) {
        speechBubble(
          char.name,
          char.spectrum,
          utterance.miniSpeech,
          utterance.questionToUser
        );
      }
    }

    // Mostra caminhos
    if (dirOutput.pathOptions.length > 0) {
      console.log(`${COLORS.magenta}Caminhos disponiveis:${COLORS.reset}`);
      dirOutput.pathOptions.forEach((p, idx) => {
        console.log(`  ${COLORS.cyan}[${idx + 1}]${COLORS.reset} ${p.label}`);
        console.log(`      ${COLORS.dim}${p.description}${COLORS.reset}`);
      });
      console.log();
    }

    // Dica do professor
    if (dirOutput.shouldInvokeTeacher && dirOutput.teacherHint) {
      console.log(
        `${COLORS.yellow}Professor:${COLORS.reset} ${dirOutput.teacherHint}\n`
      );
    }
  } catch (error) {
    console.log(`\n${COLORS.red}Erro: ${error}${COLORS.reset}\n`);
  }
}

async function main() {
  clearScreen();

  console.log(`
${COLORS.bright}${COLORS.cyan}
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║   ROGUELIKE DE POLITICA - Playground                                  ║
║                                                                       ║
║   Digite sua mensagem para iniciar o debate.                          ║
║   Use /ajuda para ver comandos disponiveis.                           ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
${COLORS.reset}
`);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = () => {
    rl.question(`${COLORS.blue}Voce > ${COLORS.reset}`, async (input) => {
      const trimmed = input.trim();

      if (!trimmed) {
        prompt();
        return;
      }

      // Comandos especiais
      if (trimmed.startsWith("/")) {
        const cmd = trimmed.toLowerCase();

        if (cmd === "/sair" || cmd === "/exit" || cmd === "/quit") {
          console.log(`\n${COLORS.cyan}Ate mais!${COLORS.reset}\n`);
          rl.close();
          process.exit(0);
        }

        if (cmd === "/status") {
          showStatus();
          prompt();
          return;
        }

        if (cmd === "/reset") {
          resetConversation();
          prompt();
          return;
        }

        if (cmd === "/ajuda" || cmd === "/help") {
          showHelp();
          prompt();
          return;
        }

        console.log(
          `${COLORS.red}Comando desconhecido. Use /ajuda${COLORS.reset}\n`
        );
        prompt();
        return;
      }

      // Processa turno normal
      await processTurn(trimmed);
      prompt();
    });
  };

  prompt();
}

main().catch(console.error);
