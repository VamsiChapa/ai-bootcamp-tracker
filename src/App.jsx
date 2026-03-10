import { useState } from "react";
import Home from "./pages/Home";
import AdminDashboard from "./pages/AdminDashboard";
import CourseLogin from "./pages/CourseLogin";
import StudentDashboard from "./pages/StudentDashboard";
import { getCurrentStudent } from "./utils/storage";
import { isConfigured } from "./lib/supabase";

function NotConfigured() {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="bg-slate-800 border border-yellow-500/50 rounded-2xl p-8 max-w-lg w-full">
        <div className="text-5xl text-center mb-4">⚙️</div>
        <h1 className="text-white font-bold text-2xl text-center mb-2">Supabase Not Configured</h1>
        <p className="text-slate-400 text-sm text-center mb-6">
          Connect a free Supabase database to enable multi-user access.
        </p>
        <ol className="space-y-3 text-sm text-slate-300">
          <li className="flex gap-3"><span className="text-yellow-400 font-bold">1.</span>Create a free account at <span className="text-blue-400">supabase.com</span></li>
          <li className="flex gap-3"><span className="text-yellow-400 font-bold">2.</span>Create a new project</li>
          <li className="flex gap-3"><span className="text-yellow-400 font-bold">3.</span>Go to <strong>SQL Editor</strong> → run <code className="bg-slate-700 px-1 rounded text-yellow-300">supabase_schema.sql</code></li>
          <li className="flex gap-3"><span className="text-yellow-400 font-bold">4.</span>Go to <strong>Settings → API</strong> → copy Project URL and anon key</li>
          <li className="flex gap-3 flex-col"><span className="flex gap-3"><span className="text-yellow-400 font-bold">5.</span>Edit <code className="bg-slate-700 px-1 rounded text-yellow-300">.env</code> file:</span>
            <pre className="bg-slate-900 rounded p-3 text-xs text-green-300 ml-5">{`VITE_SUPABASE_URL=https://xxx.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-key`}</pre>
          </li>
          <li className="flex gap-3"><span className="text-yellow-400 font-bold">6.</span>Restart: <code className="bg-slate-700 px-1 rounded text-yellow-300">npm run dev</code></li>
        </ol>
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState("home");
  const [activeCourse, setActiveCourse] = useState(null);
  const [activeStudent, setActiveStudent] = useState(null);

  if (!isConfigured) return <NotConfigured />;

  const goHome = () => { setRoute("home"); setActiveCourse(null); setActiveStudent(null); };

  const selectCourse = async (courseId) => {
    setActiveCourse(courseId);
    const existing = await getCurrentStudent(courseId);
    if (existing?.passwordHash) {
      setActiveStudent(existing.id);
      setRoute("student-dashboard");
    } else {
      setRoute("course-login");
    }
  };

  return (
    <>
      {route === "home" && (
        <Home onSelectCourse={selectCourse} onAdminLogin={() => setRoute("admin")} />
      )}
      {route === "admin" && <AdminDashboard onBack={goHome} />}
      {route === "course-login" && activeCourse && (
        <CourseLogin
          courseId={activeCourse}
          onLogin={(studentId) => { setActiveStudent(studentId); setRoute("student-dashboard"); }}
          onBack={goHome}
        />
      )}
      {route === "student-dashboard" && activeCourse && activeStudent && (
        <StudentDashboard
          courseId={activeCourse}
          studentId={activeStudent}
          onBack={() => { setRoute("course-login"); setActiveStudent(null); }}
        />
      )}
    </>
  );
}
