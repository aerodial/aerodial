export const NetworkIndicator = ({ quality }: { quality: string }) => {
  const bars =
    quality === "Good"
      ? 3
      : quality === "Fair"
        ? 2
        : quality === "Poor"
          ? 1
          : 0;
  const colorClass =
    quality === "Good"
      ? "bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,0.5)]"
      : quality === "Fair"
        ? "bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.5)]"
        : quality === "Poor"
          ? "bg-[#ef4444] shadow-[0_0_8px_rgba(239,68,68,0.5)]"
          : "bg-slate-300 dark:bg-[#3f3f46]";

  const textLabel = quality === "Unknown" ? "Analyzing..." : quality;

  return (
    <div
      className="flex items-center gap-2.5 opacity-90 hover:opacity-100 transition-opacity"
      title={`Network Quality: ${quality}`}
    >
      <span className="text-[10px] font-semibold text-slate-500 dark:text-[#a1a1aa] tracking-widest uppercase mt-0.5">
        {textLabel}
      </span>
      <div className="flex items-end gap-[3px] h-3.5">
        <div
          className={`w-1 rounded-full transition-all duration-300 ${bars >= 1 ? colorClass : "bg-slate-200 dark:bg-[#27272a]"} h-[40%]`}
        ></div>
        <div
          className={`w-1 rounded-full transition-all duration-300 ${bars >= 2 ? colorClass : "bg-slate-200 dark:bg-[#27272a]"} h-[70%]`}
        ></div>
        <div
          className={`w-1 rounded-full transition-all duration-300 ${bars >= 3 ? colorClass : "bg-slate-200 dark:bg-[#27272a]"} h-[100%]`}
        ></div>
      </div>
    </div>
  );
};