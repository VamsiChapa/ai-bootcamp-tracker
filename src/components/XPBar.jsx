export default function XPBar({ xp, maxXP, showLabel = true, height = "h-3" }) {
  const pct = Math.min(100, maxXP > 0 ? Math.round((xp / maxXP) * 100) : 0);
  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>⚡ {xp} XP</span>
          <span>{pct}%</span>
        </div>
      )}
      <div className={`w-full bg-slate-700 rounded-full ${height} overflow-hidden`}>
        <div
          className={`${height} rounded-full bg-gradient-to-r from-yellow-400 to-orange-400 transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
