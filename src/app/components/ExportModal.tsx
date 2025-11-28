"use client";

import { useState } from "react";
import type { LLMCall, Character, ConversationState, HistoryNode } from "@/domain/types";
import type { PoliticalPersonality } from "@/domain/personalities";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  debugCalls: LLMCall[];
  characters: Character[];
  treeNodes: Array<{ node: HistoryNode; depth: number }>;
  state: ConversationState;
  personalityPool: PoliticalPersonality[];
}

type ExportFormat = "json" | "markdown";
type ExportContent = "all" | "prompts" | "debate" | "characters";

export function ExportModal({
  isOpen,
  onClose,
  debugCalls,
  characters,
  treeNodes,
  state,
  personalityPool,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [content, setContent] = useState<ExportContent>("all");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const generateMarkdown = (): string => {
    const lines: string[] = [];
    const timestamp = new Date().toLocaleString("pt-BR");

    lines.push(`# Debate Export - ${timestamp}`);
    lines.push("");

    if (content === "all" || content === "debate") {
      lines.push("## Informacoes do Debate");
      lines.push("");
      lines.push(`- **Tema:** ${state.currentNode.topic || "N/A"}`);
      lines.push(`- **Foco:** ${state.currentNode.focus || "N/A"}`);
      lines.push(`- **Nivel:** ${state.currentNode.depthLevel}`);
      lines.push(`- **Modo:** ${state.currentNode.sceneMode}`);
      lines.push(`- **Turnos:** ${treeNodes.length}`);
      lines.push("");

      if (state.currentNode.centralDispute) {
        lines.push(`### Disputa Central`);
        lines.push(state.currentNode.centralDispute);
        lines.push("");
      }

      lines.push("### Historico de Turnos");
      lines.push("");
      treeNodes.forEach(({ node }, idx) => {
        lines.push(`#### Turno ${idx + 1}`);
        lines.push(`- **Usuario:** ${node.userMessage}`);
        if (node.chosenPath) {
          lines.push(`- **Caminho:** ${node.chosenPath}`);
        }
        lines.push("");
        node.utterances.forEach((u) => {
          const char = characters.find((c) => c.id === u.characterId);
          lines.push(`**${char?.name || "Desconhecido"}** (${char?.spectrum || "?"})`);
          lines.push(`> ${u.miniSpeech}`);
          lines.push("");
        });
      });
    }

    if (content === "all" || content === "characters") {
      lines.push("## Personagens Ativos");
      lines.push("");
      characters.forEach((char) => {
        lines.push(`### ${char.name}`);
        lines.push(`- **Espectro:** ${char.spectrum}`);
        lines.push(`- **Tom:** ${char.tone}`);
        lines.push(`- **Tipo:** ${char.isClassic ? "Classico" : "Maluco"}`);
        lines.push(`- **Descricao:** ${char.description}`);
        lines.push(`- **Objetivos:**`);
        char.goals.forEach((g) => lines.push(`  - ${g}`));
        lines.push("");
      });

      if (personalityPool.length > 0) {
        lines.push("## Pool de Personalidades");
        lines.push("");
        personalityPool.forEach((p) => {
          lines.push(`### ${p.label}`);
          lines.push(`- **Tipo:** ${p.isClassic ? "Classico" : "Maluco"}`);
          lines.push(`- **Descricao:** ${p.description}`);
          lines.push(`- **Crenca:** ${p.coreBelief}`);
          lines.push(`- **Keywords:** ${p.keywords.join(", ")}`);
          lines.push("");
        });
      }
    }

    if (content === "all" || content === "prompts") {
      lines.push("## Chamadas LLM");
      lines.push("");
      debugCalls.forEach((call, idx) => {
        const label =
          call.agent === "director-setup"
            ? "Director Setup"
            : call.agent === "director"
            ? "Director"
            : call.agent === "character"
            ? `Personagem: ${call.characterName}`
            : "Gerador de Personalidades";

        lines.push(`### [${idx + 1}] ${label}`);
        if (call.durationMs) {
          lines.push(`*Duracao: ${call.durationMs}ms*`);
        }
        lines.push("");
        lines.push("**System Prompt:**");
        lines.push("```");
        lines.push(call.prompt.system);
        lines.push("```");
        lines.push("");
        lines.push("**User Prompt:**");
        lines.push("```");
        lines.push(call.prompt.user);
        lines.push("```");
        lines.push("");
        lines.push("**Response:**");
        lines.push("```json");
        lines.push(call.response);
        lines.push("```");
        lines.push("");
        lines.push("---");
        lines.push("");
      });
    }

    return lines.join("\n");
  };

  const generateJSON = (): string => {
    const data: Record<string, unknown> = {};

    if (content === "all" || content === "debate") {
      data.debate = {
        topic: state.currentNode.topic,
        focus: state.currentNode.focus,
        depthLevel: state.currentNode.depthLevel,
        sceneMode: state.currentNode.sceneMode,
        centralDispute: state.currentNode.centralDispute,
        turnCount: treeNodes.length,
        history: treeNodes.map(({ node }, idx) => ({
          turnNumber: idx + 1,
          userMessage: node.userMessage,
          chosenPath: node.chosenPath,
          utterances: node.utterances.map((u) => {
            const char = characters.find((c) => c.id === u.characterId);
            return {
              character: char?.name,
              spectrum: char?.spectrum,
              speech: u.miniSpeech,
              summary: u.summary,
              keywords: u.keywords,
            };
          }),
        })),
      };
    }

    if (content === "all" || content === "characters") {
      data.characters = characters;
      data.personalityPool = personalityPool;
    }

    if (content === "all" || content === "prompts") {
      data.llmCalls = debugCalls.map((call) => ({
        agent: call.agent,
        characterName: call.characterName,
        durationMs: call.durationMs,
        timestamp: call.timestamp,
        prompt: call.prompt,
        response: call.response,
      }));
    }

    return JSON.stringify(data, null, 2);
  };

  const getExportContent = (): string => {
    return format === "markdown" ? generateMarkdown() : generateJSON();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(getExportContent());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const content = getExportContent();
    const extension = format === "markdown" ? "md" : "json";
    const mimeType = format === "markdown" ? "text/markdown" : "application/json";
    const filename = `debate-export-${Date.now()}.${extension}`;

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-yellow-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Exportar Dados</h2>
            <p className="text-sm text-gray-600 mt-1">
              Exporte os dados do debate em diferentes formatos
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Formato</label>
            <div className="flex gap-3">
              <button
                onClick={() => setFormat("markdown")}
                className={`flex-1 px-4 py-3 rounded-lg border transition-colors ${
                  format === "markdown"
                    ? "bg-blue-50 border-blue-500 text-blue-700"
                    : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                <div className="font-medium">Markdown</div>
                <div className="text-xs opacity-75">Legivel, para documentacao</div>
              </button>
              <button
                onClick={() => setFormat("json")}
                className={`flex-1 px-4 py-3 rounded-lg border transition-colors ${
                  format === "json"
                    ? "bg-blue-50 border-blue-500 text-blue-700"
                    : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                <div className="font-medium">JSON</div>
                <div className="text-xs opacity-75">Estruturado, para analise</div>
              </button>
            </div>
          </div>

          {/* Content Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Conteudo</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "all", label: "Tudo", desc: "Completo" },
                { value: "debate", label: "Debate", desc: "Turnos e falas" },
                { value: "characters", label: "Personagens", desc: "Pool e ativos" },
                { value: "prompts", label: "Prompts", desc: "Chamadas LLM" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setContent(opt.value as ExportContent)}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    content === opt.value
                      ? "bg-green-50 border-green-500 text-green-700"
                      : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="text-xs opacity-75">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Preview</label>
            <pre className="bg-gray-50 border rounded-lg p-3 text-xs overflow-auto max-h-48 whitespace-pre-wrap">
              {getExportContent().slice(0, 1000)}
              {getExportContent().length > 1000 && "\n\n... (conteudo truncado na preview)"}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 flex gap-3">
          <button
            onClick={handleCopy}
            className={`flex-1 py-2 rounded-lg transition-colors ${
              copied
                ? "bg-green-500 text-white"
                : "bg-gray-100 hover:bg-gray-200 text-gray-700"
            }`}
          >
            {copied ? "Copiado!" : "Copiar"}
          </button>
          <button
            onClick={handleDownload}
            className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg transition-colors"
          >
            Download
          </button>
          <button
            onClick={onClose}
            className="px-6 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
