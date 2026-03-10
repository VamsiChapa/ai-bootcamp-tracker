import { useState, useEffect } from "react";
import { COURSES } from "../data/courseData";
import {
  studentExists, registerStudent, loginStudent,
  setCurrentStudent, getLeaderboard,
} from "../utils/storage";

export default function CourseLogin({ courseId, onLogin, onBack }) {
  const course = COURSES[courseId];

  const [username, setUsername]             = useState("");
  const [dob, setDob]                       = useState("");
  const [displayName, setDisplayName]       = useState("");
  const [password, setPassword]             = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass]             = useState(false);
  const [step, setStep]                     = useState("identify");
  const [error, setError]                   = useState("");
  const [loading, setLoading]               = useState(false);
  const [leaderboard, setLeaderboard]       = useState([]);

  useEffect(() => {
    getLeaderboard(courseId).then(lb => setLeaderboard(lb.slice(0, 5)));
  }, [courseId]);

  if (!course) return null;

  const handleIdentify = async (e) => {
    e.preventDefault();
    setError("");
    const uname = username.trim();
    if (uname.length < 3) { setError("Username must be at least 3 characters."); return; }
    if (!dob) { setError("Please enter your date of birth."); return; }
    setLoading(true);
    const exists = await studentExists(courseId, uname);
    setLoading(false);
    setStep(exists ? "login" : "register");
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (!displayName.trim()) { setError("Please enter your display name."); return; }
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    const result = await registerStudent(courseId, username, dob, password, displayName);
    setLoading(false);
    if (!result.ok) { setError(result.error); return; }
    setCurrentStudent(courseId, result.student.id);
    onLogin(result.student.id);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!password) { setError("Please enter your password."); return; }
    setLoading(true);
    const result = await loginStudent(courseId, username, dob, password);
    setLoading(false);
    if (!result.ok) { setError(result.error); return; }
    setCurrentStudent(courseId, result.student.id);
    onLogin(result.student.id);
  };

  const resetToStep1 = () => {
    setStep("identify"); setPassword(""); setConfirmPassword(""); setDisplayName(""); setError("");
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center px-4 py-10 relative">
      <button onClick={onBack} className="absolute top-4 left-4 text-slate-400 hover:text-white text-sm transition-colors">
        ← Back
      </button>

      <div className="text-center mb-6">
        <div className="text-5xl mb-3">{course.emoji}</div>
        <h1 className="text-2xl font-bold text-white">{course.title}</h1>
        <p className="text-slate-400 text-sm mt-1">{course.subtitle}</p>
        <div className="flex justify-center gap-4 mt-2 text-xs text-slate-500">
          <span>📅 {course.totalDays} Days</span>
          <span>⏱ {course.totalHours} Hours</span>
          <span>🏆 {course.badges.length} Badges</span>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2 mb-5">
        {[0, 1].map(i => (
          <div key={i} className="flex items-center gap-2">
            {i > 0 && <div className="w-8 h-px bg-slate-600" />}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${i === 0 ? "bg-blue-600 text-white" : step !== "identify" ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-500"}`}>
              {i + 1}
            </div>
            <span className="text-xs text-slate-500 hidden sm:inline">
              {i === 0 ? "Identify" : step === "register" ? "Create Account" : "Enter Password"}
            </span>
          </div>
        ))}
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-7 w-full max-w-sm shadow-2xl">

        {step === "identify" && (
          <>
            <h2 className="text-white font-bold text-lg text-center mb-1">Welcome!</h2>
            <p className="text-slate-400 text-sm text-center mb-5">Enter your username and date of birth.</p>
            <form onSubmit={handleIdentify} className="space-y-3">
              <div>
                <label className="text-slate-400 text-xs mb-1 block">Username</label>
                <input type="text" value={username} onChange={e => { setUsername(e.target.value); setError(""); }}
                  placeholder="e.g. ravi_kumar"
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm"
                  autoFocus />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1 block">Date of Birth</label>
                <input type="date" value={dob} onChange={e => { setDob(e.target.value); setError(""); }}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-sm"
                  max={new Date().toISOString().split("T")[0]} />
              </div>
              {error && <p className="text-red-400 text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className={`w-full bg-gradient-to-r ${course.color} text-white font-bold py-2.5 rounded-xl hover:opacity-90 transition-opacity text-sm mt-1 disabled:opacity-50`}>
                {loading ? "Checking..." : "Continue →"}
              </button>
            </form>
          </>
        )}

        {step === "register" && (
          <>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-green-400 text-lg">✨</span>
              <div>
                <h2 className="text-white font-bold text-base">New Account</h2>
                <p className="text-slate-500 text-xs">Setting up <span className="text-blue-400">@{username}</span></p>
              </div>
            </div>
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="text-slate-400 text-xs mb-1 block">Display Name (shown on leaderboard)</label>
                <input type="text" value={displayName} onChange={e => { setDisplayName(e.target.value); setError(""); }}
                  placeholder="e.g. Ravi Kumar"
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm"
                  autoFocus />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1 block">Create Password</label>
                <div className="relative">
                  <input type={showPass ? "text" : "password"} value={password} onChange={e => { setPassword(e.target.value); setError(""); }}
                    placeholder="Min 4 characters"
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm pr-14" />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs">{showPass ? "Hide" : "Show"}</button>
                </div>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1 block">Confirm Password</label>
                <input type={showPass ? "text" : "password"} value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setError(""); }}
                  placeholder="Re-enter password"
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm" />
              </div>
              {error && <p className="text-red-400 text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className={`w-full bg-gradient-to-r ${course.color} text-white font-bold py-2.5 rounded-xl hover:opacity-90 transition-opacity text-sm disabled:opacity-50`}>
                {loading ? "Creating..." : "🚀 Create Account & Enter"}
              </button>
              <button type="button" onClick={resetToStep1} className="w-full text-slate-500 hover:text-slate-300 text-xs py-1 transition-colors">← Change username</button>
            </form>
          </>
        )}

        {step === "login" && (
          <>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-yellow-400 text-lg">👋</span>
              <div>
                <h2 className="text-white font-bold text-base">Welcome back!</h2>
                <p className="text-slate-500 text-xs">Logging in as <span className="text-blue-400">@{username}</span></p>
              </div>
            </div>
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="text-slate-400 text-xs mb-1 block">Password</label>
                <div className="relative">
                  <input type={showPass ? "text" : "password"} value={password} onChange={e => { setPassword(e.target.value); setError(""); }}
                    placeholder="Enter your password"
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm pr-14"
                    autoFocus />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs">{showPass ? "Hide" : "Show"}</button>
                </div>
                <p className="text-slate-600 text-xs mt-1">Forgot password? Ask your trainer to reset it.</p>
              </div>
              {error && <p className="text-red-400 text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className={`w-full bg-gradient-to-r ${course.color} text-white font-bold py-2.5 rounded-xl hover:opacity-90 transition-opacity text-sm disabled:opacity-50`}>
                {loading ? "Logging in..." : "Enter Bootcamp 🚀"}
              </button>
              <button type="button" onClick={resetToStep1} className="w-full text-slate-500 hover:text-slate-300 text-xs py-1 transition-colors">← Change username</button>
            </form>
          </>
        )}
      </div>

      {leaderboard.length > 0 && (
        <div className="w-full max-w-sm mt-5">
          <p className="text-slate-600 text-xs text-center uppercase tracking-widest mb-2">Current Leaderboard</p>
          <div className="space-y-1.5">
            {leaderboard.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-2">
                <span className="text-base">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}</span>
                <span className="flex-1 text-white text-sm font-medium truncate">{s.displayName || s.username}</span>
                <span className="text-yellow-400 text-sm font-bold">⚡ {s.xp}</span>
                <span className="text-slate-500 text-xs">{s.badges.length}🏅</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
