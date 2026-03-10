import { useState, useEffect } from "react";
import { COURSES } from "../data/courseData";
import {
  getStudents, markStudentDay, addStudentXP, awardBadge,
  getLeaderboard, clearCurrentStudent,
} from "../utils/storage";
import XPBar from "../components/XPBar";
import Badge from "../components/Badge";

const RANK_MEDALS = ["🥇", "🥈", "🥉"];

export default function StudentDashboard({ courseId, studentId, onBack }) {
  const course = COURSES[courseId];
  const [student, setStudent] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState("progress");
  const [toast, setToast] = useState(null);
  const [xpModal, setXpModal] = useState(null); // { action, xp }
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([getStudents(courseId), getLeaderboard(courseId)]).then(([students, lb]) => {
      if (!mounted) return;
      setStudent(students[studentId] || null);
      setLeaderboard(lb);
      setLoading(false);
    });
    return () => { mounted = false; };
  }, [courseId, studentId]);

  if (!course) return null;
  if (loading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <p className="text-slate-400">Loading...</p>
    </div>
  );
  if (!student) return null;

  const refresh = async () => {
    const [students, lb] = await Promise.all([getStudents(courseId), getLeaderboard(courseId)]);
    const updated = students[studentId];
    if (updated) setStudent(updated);
    setLeaderboard(lb);
  };

  const showToast = (msg, emoji = "⚡") => {
    setToast({ msg, emoji });
    setTimeout(() => setToast(null), 2500);
  };

  const handleMarkDay = async (dayNum, dayXP) => {
    if (student.days[dayNum]?.completed) return;
    const updated = await markStudentDay(courseId, studentId, dayNum, dayXP);
    if (updated) {
      setStudent(updated);
      const lb = await getLeaderboard(courseId);
      setLeaderboard(lb);
      showToast(`Day ${dayNum} complete! +${dayXP} XP`, "🎉");
      checkBadges(updated);
    }
  };

  const handleAddXP = async (action) => {
    if (!xpModal) return;
    const updated = await addStudentXP(courseId, studentId, action.xp, action.id);
    if (updated) {
      setStudent({ ...updated });
      const lb = await getLeaderboard(courseId);
      setLeaderboard(lb);
      setXpModal(null);
      showToast(`+${action.xp} XP — ${action.label}`, "⚡");
    }
  };

  const checkBadges = async (s) => {
    const daysCompleted = Object.keys(s.days).length;
    const { badges: earnedBadges } = s;
    const toBadge = async (id) => {
      if (!id || earnedBadges.includes(id)) return;
      const updated = await awardBadge(courseId, studentId, id);
      if (updated) {
        setStudent({ ...updated });
        const b = course.badges.find(x => x.id === id);
        if (b) showToast(`Badge unlocked: ${b.name}!`, b.emoji);
      }
    };

    if (daysCompleted >= 1) await toBadge(course.badges[0]?.id);
    if (daysCompleted >= 5) await toBadge(course.badges[1]?.id);
    if (daysCompleted >= 10) await toBadge(course.badges[2]?.id);
    if (daysCompleted >= course.totalDays) {
      await toBadge(course.badges.find(b => b.id.includes("graduate"))?.id);
    }
  };

  const handleAwardBadge = async (badgeId) => {
    if (student.badges.includes(badgeId)) return;
    const updated = await awardBadge(courseId, studentId, badgeId);
    if (updated) {
      setStudent({ ...updated });
      const b = course.badges.find(x => x.id === badgeId);
      if (b) showToast(`Badge unlocked: ${b.name}!`, b.emoji);
    }
  };

  const completedDays = Object.keys(student.days).length;
  const myRank = leaderboard.findIndex(s => s.id === studentId) + 1;
  const progressPct = Math.round((completedDays / course.totalDays) * 100);

  const currentDay = course.days.find(d => !student.days[d.day]?.completed);

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Top Bar */}
      <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <button
          onClick={() => { clearCurrentStudent(courseId); onBack(); }}
          className="text-slate-400 hover:text-white text-sm transition-colors"
        >
          ← Logout
        </button>
        <div className="text-center">
          <div className="text-white font-bold text-sm">{student.displayName || student.username}</div>
          <div className="text-xs text-slate-500">{course.title} · @{student.username}</div>
        </div>
        <div className="text-right">
          <div className="text-yellow-400 font-bold text-sm">⚡ {student.xp}</div>
          <div className="text-xs text-slate-500">Rank #{myRank || "—"}</div>
        </div>
      </div>

      {/* Hero Card */}
      <div className={`bg-gradient-to-r ${course.color} px-4 py-6`}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white/80 text-sm">Welcome back,</p>
              <h2 className="text-white font-bold text-2xl">{student.displayName || student.username} {course.emoji}</h2>
            </div>
            <div className="text-right">
              <div className="text-white font-bold text-3xl">{student.xp}</div>
              <div className="text-white/70 text-xs">Total XP</div>
            </div>
          </div>
          <XPBar xp={completedDays} maxXP={course.totalDays} showLabel={false} height="h-3" />
          <div className="flex justify-between text-white/70 text-xs mt-1">
            <span>{completedDays} / {course.totalDays} days</span>
            <span>{progressPct}% complete</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex border-b border-slate-700 mt-4 gap-1 overflow-x-auto">
          {["progress", "xp", "badges", "leaderboard"].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium capitalize whitespace-nowrap transition-all border-b-2 -mb-px
                ${activeTab === tab ? "border-blue-500 text-blue-400" : "border-transparent text-slate-500 hover:text-slate-300"}`}
            >
              {tab === "progress" && "📅 "}
              {tab === "xp" && "⚡ "}
              {tab === "badges" && "🏅 "}
              {tab === "leaderboard" && "🏆 "}
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="py-5">
          {/* Progress Tab */}
          {activeTab === "progress" && (
            <div>
              {currentDay && (
                <div className="bg-yellow-500/10 border border-yellow-500/40 rounded-xl p-4 mb-5 flex items-start gap-3">
                  <span className="text-2xl">🎯</span>
                  <div>
                    <p className="text-yellow-300 font-bold text-sm">Up Next — Day {currentDay.day}</p>
                    <p className="text-slate-300 text-sm">{currentDay.title}</p>
                    <p className="text-slate-500 text-xs mt-1">{currentDay.topic}</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 gap-2">
                {course.days.map((dayData) => {
                  const done = student.days[dayData.day]?.completed;
                  const isCurrent = currentDay?.day === dayData.day;
                  return (
                    <div
                      key={dayData.day}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all
                        ${done ? "bg-slate-800/60 border-green-600/40" : isCurrent ? "bg-slate-800 border-yellow-500/50" : "bg-slate-800/30 border-slate-700/50"}`}
                    >
                      <button
                        onClick={() => !done && handleMarkDay(dayData.day, 10)}
                        disabled={done}
                        className={`w-9 h-9 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all text-sm
                          ${done ? "border-green-500 bg-green-500 text-white cursor-default" : "border-slate-600 hover:border-green-400 text-slate-500 cursor-pointer"}`}
                      >
                        {done ? "✓" : dayData.day}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${done ? "text-slate-500 line-through" : "text-white"}`}>
                          Day {dayData.day}: {dayData.title}
                        </p>
                        <p className="text-slate-500 text-xs truncate">{dayData.topic}</p>
                        {dayData.miniProject && (
                          <span className="inline-block mt-1 text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full">
                            🏗 {dayData.miniProject}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex-shrink-0">+10 XP</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* XP Actions Tab */}
          {activeTab === "xp" && (
            <div>
              <p className="text-slate-400 text-sm mb-4">Earn extra XP by completing these actions. Ask your trainer to verify!</p>
              <div className="grid grid-cols-1 gap-2">
                {course.xpActions.map((action) => (
                  <button
                    key={action.id}
                    onClick={() => setXpModal(action)}
                    className="flex items-center justify-between bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-yellow-500/50 rounded-xl p-4 transition-all text-left"
                  >
                    <span className="text-slate-300 text-sm">{action.label}</span>
                    <span className="text-yellow-400 font-bold text-sm ml-3 flex-shrink-0">+{action.xp} XP</span>
                  </button>
                ))}
              </div>
              {student.xpLog?.length > 0 && (
                <div className="mt-6">
                  <p className="text-slate-500 text-xs uppercase tracking-widest mb-3">Recent XP History</p>
                  <div className="space-y-1">
                    {[...student.xpLog].reverse().slice(0, 10).map((log, i) => {
                      const action = course.xpActions.find(a => a.id === log.action);
                      return (
                        <div key={i} className="flex justify-between text-xs text-slate-500 py-1 border-b border-slate-800">
                          <span>{action?.label || log.action}</span>
                          <span className="text-yellow-500">+{log.xp} XP</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Badges Tab */}
          {activeTab === "badges" && (
            <div>
              <p className="text-slate-400 text-sm mb-5">Collect all badges by completing challenges!</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                {course.badges.map((badge) => (
                  <div key={badge.id} className="flex flex-col items-center text-center">
                    <Badge badge={badge} earned={student.badges.includes(badge.id)} size="md" />
                    <p className="text-slate-500 text-xs mt-1 leading-tight">{badge.desc}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 bg-slate-800 border border-slate-700 rounded-xl p-4">
                <p className="text-white font-medium text-sm mb-3">🏅 Award a Badge (Trainer)</p>
                <div className="flex flex-wrap gap-2">
                  {course.badges.map((badge) => (
                    <button
                      key={badge.id}
                      onClick={() => handleAwardBadge(badge.id)}
                      disabled={student.badges.includes(badge.id)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all
                        ${student.badges.includes(badge.id)
                          ? "border-green-600/40 text-green-400 cursor-default"
                          : "border-slate-600 text-slate-400 hover:border-yellow-500 hover:text-yellow-400"
                        }`}
                    >
                      {badge.emoji} {badge.name} {student.badges.includes(badge.id) ? "✓" : ""}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Leaderboard Tab */}
          {activeTab === "leaderboard" && (
            <div>
              <p className="text-slate-400 text-sm mb-4">How you stack up against your batch!</p>
              <div className="space-y-2">
                {leaderboard.length === 0 ? (
                  <p className="text-slate-500 text-center py-10">No students yet. Be the first!</p>
                ) : (
                  leaderboard.map((s, i) => (
                    <div
                      key={s.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all
                        ${s.id === studentId ? "bg-blue-500/10 border-blue-500/40" : "bg-slate-800/50 border-slate-700"}`}
                    >
                      <span className="text-xl w-8 text-center flex-shrink-0">
                        {i < 3 ? RANK_MEDALS[i] : `#${i + 1}`}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-sm ${s.id === studentId ? "text-blue-300" : "text-white"}`}>
                          {s.displayName || s.username} {s.id === studentId ? "(You)" : ""}
                        </p>
                        <div className="flex gap-2 text-xs text-slate-500">
                          <span>{Object.keys(s.days).length} days</span>
                          <span>{s.badges.length} badges</span>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-yellow-400 font-bold text-sm">⚡ {s.xp}</div>
                        <div className="flex gap-0.5 mt-1 justify-end">
                          {s.badges.slice(0, 4).map(bid => {
                            const b = course.badges.find(x => x.id === bid);
                            return b ? <span key={bid} className="text-xs">{b.emoji}</span> : null;
                          })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* XP Confirm Modal */}
      {xpModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-5xl text-center mb-3">⚡</div>
            <h3 className="text-white font-bold text-lg text-center mb-1">Confirm XP Reward</h3>
            <p className="text-slate-400 text-sm text-center mb-2">{xpModal.label}</p>
            <div className="text-yellow-400 font-bold text-3xl text-center mb-6">+{xpModal.xp} XP</div>
            <div className="flex gap-3">
              <button
                onClick={() => handleAddXP(xpModal)}
                className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-bold py-3 rounded-xl transition-all"
              >
                Claim XP!
              </button>
              <button
                onClick={() => setXpModal(null)}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-3 rounded-xl transition-all text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 border border-slate-600 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2 z-50 animate-bounce-slow">
          <span className="text-xl">{toast.emoji}</span>
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
