import { useState } from "react";
import { COURSES, ADMIN_PASSWORD } from "../data/courseData";

export default function Home({ onSelectCourse, onAdminLogin }) {
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setShowAdminModal(false);
      setPassword("");
      setError("");
      onAdminLogin();
    } else {
      setError("Incorrect password. Try again.");
    }
  };

  const courseList = Object.values(COURSES);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="text-center py-14 px-4">
        <div className="text-6xl mb-4">🤖</div>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-3">
          AI Learning Bootcamp
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          Track your journey, earn XP, collect badges, and become an AI builder!
        </p>
      </div>

      {/* Course Cards */}
      <div className="max-w-5xl mx-auto px-4 pb-8">
        <h2 className="text-slate-400 text-sm font-semibold uppercase tracking-widest mb-4 text-center">
          Select Your Course
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {courseList.map((course) => (
            <button
              key={course.id}
              onClick={() => onSelectCourse(course.id)}
              className="card-hover text-left bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-blue-500 group transition-all"
            >
              <div className="text-5xl mb-4">{course.emoji}</div>
              <div className={`text-xs font-bold uppercase tracking-widest mb-1 bg-gradient-to-r ${course.color} bg-clip-text text-transparent`}>
                {course.title}
              </div>
              <h3 className="text-white font-bold text-lg mb-2 group-hover:text-blue-300 transition-colors">
                {course.subtitle}
              </h3>
              <p className="text-slate-400 text-sm mb-4">{course.description}</p>
              <div className="flex gap-3 text-xs text-slate-500">
                <span>📅 {course.totalDays} Days</span>
                <span>⏱ {course.totalHours} Hours</span>
                <span>🏆 {course.badges.length} Badges</span>
              </div>
            </button>
          ))}
        </div>

        {/* Admin Access */}
        <div className="mt-10 text-center">
          <button
            onClick={() => setShowAdminModal(true)}
            className="text-slate-500 hover:text-slate-300 text-sm underline underline-offset-4 transition-colors"
          >
            🔐 Trainer / Admin Access
          </button>
        </div>
      </div>

      {/* Admin Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 w-full max-w-sm shadow-2xl">
            <div className="text-4xl text-center mb-3">🔐</div>
            <h2 className="text-white font-bold text-xl text-center mb-1">Admin Access</h2>
            <p className="text-slate-400 text-sm text-center mb-6">Trainer Journey Dashboard</p>
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                placeholder="Enter admin password"
                className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                autoFocus
              />
              {error && <p className="text-red-400 text-sm">{error}</p>}
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-3 rounded-xl transition-all"
              >
                Enter Dashboard
              </button>
              <button
                type="button"
                onClick={() => { setShowAdminModal(false); setPassword(""); setError(""); }}
                className="w-full text-slate-500 hover:text-slate-300 py-2 transition-colors text-sm"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
