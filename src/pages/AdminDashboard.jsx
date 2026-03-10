import { useState, useEffect } from "react";
import { TRAINER_JOURNEY, COURSES } from "../data/courseData";
import { getTrainerProgress, saveTrainerProgress, getStudents, adminResetPassword } from "../utils/storage";
import XPBar from "../components/XPBar";

const PHASE_COLORS = {
  1: "border-blue-500 bg-blue-500/10",
  2: "border-purple-500 bg-purple-500/10",
  3: "border-orange-500 bg-orange-500/10",
  4: "border-green-500 bg-green-500/10",
};
const PHASE_BADGE = {
  1: "bg-blue-500/20 text-blue-300",
  2: "bg-purple-500/20 text-purple-300",
  3: "bg-orange-500/20 text-orange-300",
  4: "bg-green-500/20 text-green-300",
};

const MAX_XP = TRAINER_JOURNEY.days.reduce((s, d) => s + d.xp, 0);

export default function AdminDashboard({ onBack }) {
  const [progress, setProgress] = useState({ days: {}, xp: 0 });
  const [allStudents, setAllStudents] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [activePhase, setActivePhase] = useState(null);
  const [mainTab, setMainTab] = useState("journey"); // "journey" | "students"
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Students management state
  const [resetModal, setResetModal] = useState(null); // { courseId, studentId, name }
  const [newPassword, setNewPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  // Load trainer progress on mount
  useEffect(() => {
    getTrainerProgress().then(p => setProgress(p));
  }, []);

  // Load students when switching to students tab
  useEffect(() => {
    if (mainTab !== "students") return;
    setLoadingStudents(true);
    Promise.all(Object.values(COURSES).map(async course => {
      const students = await getStudents(course.id);
      return Object.values(students).map(s => ({ ...s, courseId: course.id, courseTitle: course.title, courseEmoji: course.emoji }));
    })).then(results => {
      setAllStudents(results.flat());
      setLoadingStudents(false);
    });
  }, [mainTab]);

  const completedCount = Object.values(progress.days).filter(d => d.completed).length;
  const totalXP = TRAINER_JOURNEY.days
    .filter(d => progress.days[d.day]?.completed)
    .reduce((s, d) => s + d.xp, 0);

  const toggleDay = async (dayData) => {
    const prev = progress.days[dayData.day];
    const newDays = {
      ...progress.days,
      [dayData.day]: {
        completed: !prev?.completed,
        note: prev?.note || "",
        completedAt: !prev?.completed ? Date.now() : null,
      },
    };
    const newProgress = { ...progress, days: newDays };
    setProgress(newProgress);
    await saveTrainerProgress(newProgress);
  };

  const openNote = (dayData) => {
    setSelectedDay(dayData);
    setNoteText(progress.days[dayData.day]?.note || "");
  };

  const saveNote = async () => {
    if (!selectedDay) return;
    const newDays = {
      ...progress.days,
      [selectedDay.day]: {
        ...(progress.days[selectedDay.day] || {}),
        note: noteText,
      },
    };
    const newProgress = { ...progress, days: newDays };
    setProgress(newProgress);
    setSelectedDay(null);
    await saveTrainerProgress(newProgress);
  };

  const phaseGroups = TRAINER_JOURNEY.phases.map((phase, idx) => ({
    ...phase,
    phaseNum: idx + 1,
    days: TRAINER_JOURNEY.days.filter(d => d.phase === idx + 1),
  }));

  const currentDay = TRAINER_JOURNEY.days.find(d => !progress.days[d.day]?.completed);

  const handleResetPassword = async () => {
    setResetError("");
    if (newPassword.length < 4) { setResetError("Password must be at least 4 characters."); return; }
    if (newPassword !== resetConfirm) { setResetError("Passwords do not match."); return; }
    setResetLoading(true);
    await adminResetPassword(resetModal.courseId, resetModal.studentId, newPassword);
    setResetLoading(false);
    setResetSuccess(`Password reset for ${resetModal.name}.`);
    setTimeout(() => { setResetModal(null); setNewPassword(""); setResetConfirm(""); setResetSuccess(""); setResetError(""); }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Top Bar */}
      <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <button onClick={onBack} className="text-slate-400 hover:text-white text-sm flex items-center gap-2 transition-colors">
          ← Back
        </button>
        <div className="flex items-center gap-2">
          <span className="text-2xl">🚀</span>
          <span className="text-white font-bold hidden sm:inline">Admin Panel</span>
        </div>
        <div className="text-yellow-400 font-bold text-sm">⚡ {totalXP} XP</div>
      </div>

      {/* Main Tab Switcher */}
      <div className="max-w-4xl mx-auto px-4 pt-4">
        <div className="flex gap-2 bg-slate-800 border border-slate-700 rounded-xl p-1 w-fit">
          <button
            onClick={() => setMainTab("journey")}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${mainTab === "journey" ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"}`}
          >
            🚀 My Journey
          </button>
          <button
            onClick={() => setMainTab("students")}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${mainTab === "students" ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"}`}
          >
            👥 Students {allStudents.length > 0 ? `(${allStudents.length})` : ""}
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-4">

        {/* ══ STUDENTS TAB ══════════════════════════════════════════════ */}
        {mainTab === "students" && (
          <div>
            {loadingStudents ? (
              <div className="text-center py-16 text-slate-500">Loading students...</div>
            ) : allStudents.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <div className="text-5xl mb-3">👥</div>
                <p>No students enrolled yet.</p>
              </div>
            ) : (
              Object.values(COURSES).map(course => {
                const courseStudents = allStudents.filter(s => s.courseId === course.id);
                if (courseStudents.length === 0) return null;
                return (
                  <div key={course.id} className="mb-8">
                    <div className={`flex items-center gap-2 mb-3 px-3 py-2 rounded-lg border ${course.id === "course1" ? "border-blue-500/40 bg-blue-500/5" : course.id === "course2" ? "border-purple-500/40 bg-purple-500/5" : "border-orange-500/40 bg-orange-500/5"}`}>
                      <span className="text-xl">{course.emoji}</span>
                      <span className="text-white font-bold">{course.title} — {course.subtitle}</span>
                      <span className="ml-auto text-slate-400 text-sm">{courseStudents.length} student{courseStudents.length !== 1 ? "s" : ""}</span>
                    </div>
                    <div className="space-y-2">
                      {courseStudents.map(s => (
                        <div key={s.id} className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3">
                          <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                            {(s.displayName || s.username || "?")[0].toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-medium text-sm">{s.displayName || s.username}</p>
                            <div className="flex gap-3 text-xs text-slate-500">
                              <span>@{s.username}</span>
                              <span>DOB: {s.dob || "—"}</span>
                              <span>{Object.keys(s.days || {}).length} days</span>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="text-yellow-400 text-sm font-bold">⚡ {s.xp}</div>
                            <div className="text-slate-500 text-xs">{(s.badges || []).length} badges</div>
                          </div>
                          <button
                            onClick={() => { setResetModal({ courseId: s.courseId, studentId: s.id, name: s.displayName || s.username }); setNewPassword(""); setResetConfirm(""); setResetError(""); setResetSuccess(""); }}
                            className="ml-2 flex-shrink-0 px-3 py-1.5 bg-slate-700 hover:bg-red-500/20 border border-slate-600 hover:border-red-500/50 text-slate-400 hover:text-red-300 rounded-lg text-xs transition-all"
                            title="Reset password"
                          >
                            🔑 Reset
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ══ JOURNEY TAB ═══════════════════════════════════════════════ */}
        {mainTab === "journey" && <>
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Days Done", value: `${completedCount}/50`, emoji: "📅" },
            { label: "Total XP", value: totalXP, emoji: "⚡" },
            { label: "Progress", value: `${Math.round((completedCount / 50) * 100)}%`, emoji: "📊" },
            { label: "Next Day", value: currentDay ? `Day ${currentDay.day}` : "DONE! 🎓", emoji: "🎯" },
          ].map(stat => (
            <div key={stat.label} className="bg-slate-800 rounded-xl p-4 text-center border border-slate-700">
              <div className="text-2xl mb-1">{stat.emoji}</div>
              <div className="text-white font-bold text-lg">{stat.value}</div>
              <div className="text-slate-500 text-xs">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* XP Bar */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-6">
          <p className="text-slate-400 text-xs mb-2">Overall Journey Progress</p>
          <XPBar xp={totalXP} maxXP={MAX_XP} height="h-4" />
        </div>

        {/* Phase Tabs */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          <button
            onClick={() => setActivePhase(null)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${activePhase === null ? "bg-white text-slate-900" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}
          >
            All Phases
          </button>
          {TRAINER_JOURNEY.phases.map((p, i) => (
            <button
              key={i}
              onClick={() => setActivePhase(i + 1)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${activePhase === i + 1 ? "bg-white text-slate-900" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}
            >
              {p.emoji} {p.name}
            </button>
          ))}
        </div>

        {/* Days Grid */}
        {phaseGroups
          .filter(pg => activePhase === null || pg.phaseNum === activePhase)
          .map((pg) => {
            const phaseDone = pg.days.filter(d => progress.days[d.day]?.completed).length;
            const phaseXP = pg.days.filter(d => progress.days[d.day]?.completed).reduce((s, d) => s + d.xp, 0);
            return (
              <div key={pg.phaseNum} className="mb-8">
                <div className={`flex items-center justify-between mb-3 px-3 py-2 rounded-lg border ${PHASE_COLORS[pg.phaseNum]}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{pg.emoji}</span>
                    <div>
                      <span className="text-white font-bold">Phase {pg.phaseNum}: {pg.name}</span>
                      <span className="text-slate-400 text-xs ml-2">(Days {pg.days[0]?.day}–{pg.days[pg.days.length - 1]?.day})</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-white font-bold text-sm">{phaseDone}/{pg.days.length}</div>
                    <div className="text-yellow-400 text-xs">⚡ {phaseXP} XP</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pg.days.map((dayData) => {
                    const done = progress.days[dayData.day]?.completed;
                    const hasNote = !!progress.days[dayData.day]?.note;
                    const isCurrent = !done && currentDay?.day === dayData.day;
                    return (
                      <div
                        key={dayData.day}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all
                          ${done ? "bg-slate-800/80 border-green-600/50" : isCurrent ? "bg-slate-800 border-yellow-500/60 animate-pulse-slow" : "bg-slate-800/50 border-slate-700"}`}
                      >
                        <button
                          onClick={() => toggleDay(dayData)}
                          className={`w-8 h-8 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all
                            ${done ? "border-green-500 bg-green-500 text-white" : "border-slate-600 hover:border-green-400"}`}
                        >
                          {done ? "✓" : <span className="text-xs text-slate-500">{dayData.day}</span>}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${done ? "text-slate-400 line-through" : "text-white"}`}>
                            Day {dayData.day}: {dayData.title}
                          </p>
                          {isCurrent && <span className="text-yellow-400 text-xs">← Next up</span>}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <span className="text-yellow-500 text-xs">+{dayData.xp}</span>
                          <button
                            onClick={() => openNote(dayData)}
                            className={`w-6 h-6 rounded text-xs flex items-center justify-center transition-colors ${hasNote ? "text-blue-400" : "text-slate-600 hover:text-slate-400"}`}
                            title="Add note"
                          >
                            📝
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </>}
      </div>

      {/* ── Password Reset Modal ──────────────────────────────────── */}
      {resetModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-3xl text-center mb-2">🔑</div>
            <h3 className="text-white font-bold text-lg text-center mb-1">Reset Password</h3>
            <p className="text-slate-400 text-sm text-center mb-5">
              Setting new password for <span className="text-blue-400 font-medium">{resetModal.name}</span>
            </p>
            {resetSuccess ? (
              <div className="text-green-400 text-center py-4 font-medium">✓ {resetSuccess}</div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-slate-400 text-xs mb-1 block">New Password</label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={e => { setNewPassword(e.target.value); setResetError(""); }}
                    placeholder="Min 4 characters"
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-xs mb-1 block">Confirm New Password</label>
                  <input
                    type="text"
                    value={resetConfirm}
                    onChange={e => { setResetConfirm(e.target.value); setResetError(""); }}
                    placeholder="Re-enter password"
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm"
                  />
                </div>
                {resetError && <p className="text-red-400 text-xs">{resetError}</p>}
                <div className="flex gap-3 pt-1">
                  <button
                    onClick={handleResetPassword}
                    disabled={resetLoading}
                    className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition-all text-sm"
                  >
                    {resetLoading ? "Resetting..." : "Reset Password"}
                  </button>
                  <button
                    onClick={() => setResetModal(null)}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-2.5 rounded-xl transition-all text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Note Modal */}
      {selectedDay && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-white font-bold mb-1">Day {selectedDay.day} Notes</h3>
            <p className="text-slate-400 text-sm mb-4">{selectedDay.title}</p>
            <textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="What did you learn? Any blockers? Key takeaways..."
              className="w-full h-32 bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none text-sm"
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={saveNote}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-xl transition-all text-sm"
              >
                Save Note
              </button>
              <button
                onClick={() => setSelectedDay(null)}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-2 rounded-xl transition-all text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
