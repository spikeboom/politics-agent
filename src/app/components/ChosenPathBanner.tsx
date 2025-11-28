interface ChosenPathBannerProps {
  chosenPath: string | undefined;
}

export function ChosenPathBanner({ chosenPath }: ChosenPathBannerProps) {
  if (!chosenPath) return null;

  return (
    <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-2">
        <span className="text-blue-600">📍</span>
        <span className="text-sm text-blue-800">
          <span className="font-medium">Você escolheu:</span> {chosenPath}
        </span>
      </div>
    </div>
  );
}
