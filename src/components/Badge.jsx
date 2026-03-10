export default function Badge({ badge, earned = false, size = "md" }) {
  const sizes = {
    sm: "w-10 h-10 text-lg",
    md: "w-14 h-14 text-2xl",
    lg: "w-20 h-20 text-4xl",
  };
  return (
    <div className="flex flex-col items-center gap-1" title={badge.desc}>
      <div
        className={`${sizes[size]} rounded-full flex items-center justify-center border-2 transition-all
          ${earned
            ? "border-yellow-400 bg-yellow-400/20 shadow-lg shadow-yellow-400/30"
            : "border-slate-600 bg-slate-800 opacity-40 grayscale"
          }`}
      >
        {badge.emoji}
      </div>
      {size !== "sm" && (
        <span className={`text-xs text-center font-medium ${earned ? "text-yellow-400" : "text-slate-500"}`}>
          {badge.name}
        </span>
      )}
    </div>
  );
}
