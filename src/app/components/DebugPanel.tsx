"use client";

import { useState } from "react";
import type { LLMCall } from "@/domain/types";

interface DebugPanelProps {
  calls: LLMCall[];
}

function formatDuration(ms?: number): string {
  if (!ms) return "";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function getAgentLabel(agent: LLMCall["agent"]): string {
  const labels: Record<LLMCall["agent"], string> = {
    director: "Director",
    "director-setup": "Director (Setup)",
    character: "Personagem",
    "personality-generator": "Gerador de Personalidades",
  };
  return labels[agent];
}

function getAgentColor(agent: LLMCall["agent"]): string {
  const colors: Record<LLMCall["agent"], string> = {
    director: "bg-blue-100 text-blue-800",
    "director-setup": "bg-purple-100 text-purple-800",
    character: "bg-green-100 text-green-800",
    "personality-generator": "bg-orange-100 text-orange-800",
  };
  return colors[agent];
}

interface CollapsibleSectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function CollapsibleSection({ title, children, defaultOpen = false }: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-gray-200 mt-2 pt-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 w-full text-left"
      >
        <svg
          className={`w-3 h-3 transition-transform ${isOpen ? "rotate-90" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        {title}
      </button>
      {isOpen && (
        <pre className="mt-2 p-2 bg-gray-50 rounded text-xs overflow-x-auto max-h-60 overflow-y-auto whitespace-pre-wrap break-words">
          {children}
        </pre>
      )}
    </div>
  );
}

function LLMCallCard({ call }: { call: LLMCall }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-3 bg-white hover:bg-gray-50 transition-colors text-left"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? "rotate-90" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className={`text-xs px-2 py-0.5 rounded ${getAgentColor(call.agent)}`}>
              {getAgentLabel(call.agent)}
            </span>
            {call.characterName && (
              <span className="text-sm text-gray-700 font-medium">{call.characterName}</span>
            )}
          </div>
          {call.durationMs && (
            <span className="text-xs text-gray-400">{formatDuration(call.durationMs)}</span>
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-3 pb-3 bg-gray-50">
          <CollapsibleSection title="System Prompt">
            {call.prompt.system}
          </CollapsibleSection>
          <CollapsibleSection title="User Prompt">
            {call.prompt.user}
          </CollapsibleSection>
          <CollapsibleSection title="Response" defaultOpen>
            {call.response}
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
}

export function DebugPanel({ calls }: DebugPanelProps) {
  const [copied, setCopied] = useState(false);

  const formatAllCalls = (): string => {
    return calls
      .map((call, idx) => {
        const separator = "=".repeat(80);
        const header = `[${idx + 1}/${calls.length}] ${getAgentLabel(call.agent)}${call.characterName ? ` - ${call.characterName}` : ""} ${call.durationMs ? `(${formatDuration(call.durationMs)})` : ""}`;

        return `${separator}
${header}
${separator}

--- SYSTEM PROMPT ---
${call.prompt.system}

--- USER PROMPT ---
${call.prompt.user}

--- RESPONSE ---
${call.response}
`;
      })
      .join("\n\n");
  };

  const handleCopyAll = async () => {
    const text = formatAllCalls();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (calls.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Debug</h3>
        <p className="text-sm text-gray-500 text-center py-4">
          Nenhuma chamada LLM registrada ainda.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <span>Debug - Chamadas LLM</span>
          <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full">
            {calls.length}
          </span>
        </h3>
        <button
          onClick={handleCopyAll}
          className={`text-xs px-2 py-1 rounded transition-colors ${
            copied
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 hover:bg-gray-200 text-gray-600"
          }`}
        >
          {copied ? "Copiado!" : "Copiar tudo"}
        </button>
      </div>

      <div className="space-y-2 max-h-[500px] overflow-y-auto">
        {calls.map((call) => (
          <LLMCallCard key={call.id} call={call} />
        ))}
      </div>
    </div>
  );
}
