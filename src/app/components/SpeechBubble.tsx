import type { Character, Utterance } from "@/domain/types";

interface SpeechBubbleProps {
  utterance: Utterance;
  character: Character;
}

const spectrumColors: Record<string, string> = {
  liberal: "border-blue-500 bg-blue-50",
  socialdemocrata: "border-red-500 bg-red-50",
  conservador: "border-amber-600 bg-amber-50",
  progressista: "border-purple-500 bg-purple-50",
  libertario: "border-yellow-500 bg-yellow-50",
  centrista: "border-gray-500 bg-gray-50",
};

const spectrumBadge: Record<string, string> = {
  liberal: "bg-blue-100 text-blue-800",
  socialdemocrata: "bg-red-100 text-red-800",
  conservador: "bg-amber-100 text-amber-800",
  progressista: "bg-purple-100 text-purple-800",
  libertario: "bg-yellow-100 text-yellow-800",
  centrista: "bg-gray-100 text-gray-800",
};

export function SpeechBubble({ utterance, character }: SpeechBubbleProps) {
  const colorClass = spectrumColors[character.spectrum] || spectrumColors.centrista;
  const badgeClass = spectrumBadge[character.spectrum] || spectrumBadge.centrista;

  return (
    <div className={`rounded-lg border-l-4 p-4 mb-4 ${colorClass}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="font-semibold text-gray-900">{character.name}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${badgeClass}`}>
          {character.spectrum}
        </span>
      </div>

      <div className="text-gray-800 whitespace-pre-line mb-3">
        {utterance.miniSpeech}
      </div>

      <div className="border-t border-gray-200 pt-3 mt-3">
        <p className="text-sm text-amber-700 font-medium">
          {utterance.questionToUser}
        </p>
      </div>

      <div className="flex flex-wrap gap-1 mt-2">
        {utterance.keywords.map((kw) => (
          <span
            key={kw}
            className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded"
          >
            {kw}
          </span>
        ))}
      </div>
    </div>
  );
}
