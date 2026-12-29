import { useCallback, useEffect, useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Trophy,
  UserRound,
  Users,
  X,
  XCircle,
  MinusCircle,
} from "lucide-react";

// ==========================================
// API
// ==========================================

const BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
const API_URL = BASE_URL ? `${BASE_URL}/api/admin` : "";

const STATUS = {
  submitted: {
    label: "Topshirgan",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  expired: {
    label: "Vaqti tugagan",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  in_progress: {
    label: "Jarayonda",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  not_started: {
    label: "Boshlamagan",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("uz-UZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return "—";

  const value = Number(seconds);

  if (!Number.isFinite(value)) return "—";

  return `${Math.floor(value / 60)} daq. ${value % 60} son.`;
};

const getEventName = (type) =>
  ({
    tab_hidden: "Sahifadan chiqildi",
    tab_visible: "Sahifaga qaytildi",
    window_blur: "Oyna fokusdan chiqdi",
    window_focus: "Oyna fokusga qaytdi",
  })[type] || "Noma'lum hodisa";

function MathText({ text }) {
  if (text === undefined || text === null || text === "") {
    return null;
  }

  const parts = String(text).split(
    /(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g,
  );

  return (
    <span>
      {parts.map((part, index) => {
        const display =
          (part.startsWith("\\[") && part.endsWith("\\]")) ||
          (part.startsWith("$$") && part.endsWith("$$"));

        const inline =
          (part.startsWith("\\(") && part.endsWith("\\)")) ||
          (part.startsWith("$") &&
            part.endsWith("$") &&
            !part.startsWith("$$"));

        if (!display && !inline) {
          return (
            <span key={index} className="whitespace-pre-wrap">
              {part}
            </span>
          );
        }

        const math = display
          ? part.slice(2, -2)
          : part.startsWith("\\(")
            ? part.slice(2, -2)
            : part.slice(1, -1);

        const html = katex.renderToString(math, {
          throwOnError: false,
          strict: "ignore",
          displayMode: display,
          output: "html",
        });

        return display ? (
          <div
            key={index}
            className="my-3 overflow-x-auto py-1 text-center"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <span
            key={index}
            className="inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}

// ==========================================
// SMALL COMPONENTS
// ==========================================

function StatCard({ title, value, subtitle, icon: Icon, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-700",
    navy: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-3 ${tones[tone]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const item = STATUS[status] || STATUS.not_started;

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold ${item.className}`}
    >
      {item.label}
    </span>
  );
}

function SectionHeading({ title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ title }) {
  return (
    <div className="px-5 py-14 text-center">
      <BookOpen size={30} className="mx-auto text-slate-300" />
      <p className="mt-3 text-sm font-semibold text-slate-500">{title}</p>
    </div>
  );
}

// ==========================================
// MAIN ADMIN PANEL
// ==========================================

export default function AdminPanel() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("adminToken") || "",
  );

  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [students, setStudents] = useState([]);
  const [monitoringEvents, setMonitoringEvents] = useState([]);

  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [monitoringError, setMonitoringError] = useState("");

  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [testFilter, setTestFilter] = useState("all");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // ==========================================
  // LOGIN
  // ==========================================

  const handleLogin = async (event) => {
    event.preventDefault();

    if (!password.trim()) {
      setLoginError("Admin parolini kiriting.");
      return;
    }

    if (!API_URL) {
      setLoginError("VITE_API_URL sozlamasi topilmadi.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success || !data?.token) {
        throw new Error(data?.message || "Tizimga kirishda xatolik.");
      }

      sessionStorage.setItem("adminToken", data.token);
      setToken(data.token);
      setPassword("");
    } catch (error) {
      setLoginError(error.message);
      setPassword("");
    } finally {
      setLoginLoading(false);
    }
  };

  // ==========================================
  // AUTHENTICATED REQUEST
  // ==========================================

  const adminFetch = useCallback(
    async (url) => {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        setToken("");
        throw new Error("Sessiya tugadi. Qayta tizimga kiring.");
      }

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Ma'lumotlarni olishda xatolik.");
      }

      return data;
    },
    [token],
  );

  // ==========================================
  // LOAD DATA
  // ==========================================

  const loadStudents = useCallback(async () => {
    if (!token) return;

    try {
      const data = await adminFetch(`${API_URL}/students`);
      setStudents(data.students || []);
      setPageError("");
    } catch (error) {
      setPageError(error.message);
    }
  }, [token, adminFetch]);

  const loadMonitoring = useCallback(async () => {
    if (!token) return;

    try {
      const data = await adminFetch(`${API_URL}/monitoring`);
      setMonitoringEvents(data.events || []);
      setMonitoringError("");
    } catch (error) {
      setMonitoringError(error.message);
    }
  }, [token, adminFetch]);

  const refreshAll = useCallback(async () => {
    if (!token) return;

    setLoading(true);

    await Promise.allSettled([loadStudents(), loadMonitoring()]);

    setLoading(false);
  }, [token, loadStudents, loadMonitoring]);

  useEffect(() => {
    if (token) refreshAll();
  }, [token, refreshAll]);

  // Dashboarddagi sessiya muddatlari ham yangilanib turishi uchun
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(() => {
      refreshAll();
    }, 30000);

    return () => clearInterval(interval);
  }, [token, refreshAll]);

  // ==========================================
  // STUDENT DETAILS
  // ==========================================

  const openStudent = async (id) => {
    setSelectedStudent(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const data = await adminFetch(`${API_URL}/students/${id}`);
      setSelectedStudent(data.student);
    } catch (error) {
      setDetailError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeStudent = () => {
    setSelectedStudent(null);
    setDetailError("");
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = () => {
    sessionStorage.removeItem("adminToken");

    setToken("");
    setPassword("");
    setStudents([]);
    setMonitoringEvents([]);
    setSelectedStudent(null);
    setActivePage("dashboard");
  };

  // ==========================================
  // STATISTICS
  // ==========================================

  const allResults = useMemo(
    () => students.flatMap((student) => student.test_results || []),
    [students],
  );

  const totalStudents = students.length;
  const totalTests = allResults.length;

  const countStatus = (status) =>
    students.filter((student) => student.test_status === status).length;

  const completedStudents = countStatus("submitted");
  const expiredStudents = countStatus("expired");
  const inProgressStudents = countStatus("in_progress");
  const notStartedStudents = countStatus("not_started");

  const participationRate = totalStudents
    ? Math.round((completedStudents / totalStudents) * 100)
    : 0;

  const totalCorrect = allResults.reduce(
    (sum, result) => sum + (Number(result.correct_answers) || 0),
    0,
  );

  const totalWrong = allResults.reduce(
    (sum, result) => sum + (Number(result.wrong_answers) || 0),
    0,
  );

  const totalUnanswered = allResults.reduce(
    (sum, result) => sum + (Number(result.unanswered) || 0),
    0,
  );

  const totalQuestions = allResults.reduce(
    (sum, result) => sum + (Number(result.total_questions) || 0),
    0,
  );

  const averageScore = totalQuestions
    ? Math.round((totalCorrect / totalQuestions) * 100)
    : 0;

  const groupStatistics = [
    { name: "1–4-sinflar", min: 1, max: 4 },
    { name: "5–8-sinflar", min: 5, max: 8 },
    { name: "9–11-sinflar", min: 9, max: 11 },
  ].map((group) => {
    const groupStudents = students.filter((student) => {
      const grade = Number(student.grade);
      return grade >= group.min && grade <= group.max;
    });

    const completed = groupStudents.filter(
      (student) => student.test_status === "submitted",
    ).length;

    return {
      ...group,
      total: groupStudents.length,
      completed,
      percentage: groupStudents.length
        ? Math.round((completed / groupStudents.length) * 100)
        : 0,
    };
  });

  const subjectStatistics = Object.values(
    allResults.reduce((acc, result) => {
      const name = result.subjects?.name || "Noma'lum fan";

      if (!acc[name]) {
        acc[name] = {
          name,
          tests: 0,
          correct: 0,
          questions: 0,
        };
      }

      acc[name].tests += 1;
      acc[name].correct += Number(result.correct_answers) || 0;
      acc[name].questions += Number(result.total_questions) || 0;

      return acc;
    }, {}),
  ).map((subject) => ({
    ...subject,
    percentage: subject.questions
      ? Math.round((subject.correct / subject.questions) * 100)
      : 0,
  }));

  // ==========================================
  // FILTERING
  // ==========================================

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        !query ||
        student.full_name?.toLowerCase().includes(query) ||
        student.phone?.toLowerCase().includes(query) ||
        String(student.grade).includes(query);

      const matchesGrade =
        gradeFilter === "all" || String(student.grade) === gradeFilter;

      const matchesStatus =
        testFilter === "all" || student.test_status === testFilter;

      return matchesSearch && matchesGrade && matchesStatus;
    });
  }, [students, search, gradeFilter, testFilter]);

  // ==========================================
  // NAVIGATION
  // ==========================================

  const navItems = [
    {
      id: "dashboard",
      label: "Bosh sahifa",
      icon: LayoutDashboard,
    },
    {
      id: "students",
      label: "O'quvchilar",
      icon: Users,
    },
    {
      id: "monitoring",
      label: "Test monitoringi",
      icon: Activity,
    },
    {
      id: "results",
      label: "Natijalar",
      icon: Trophy,
    },
  ];

  const navigate = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  // ==========================================
  // LOGIN SCREEN
  // ==========================================

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#eef2f7] px-4 py-8">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          <div className="bg-[#142746] px-8 py-9 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              <ShieldCheck size={34} />
            </div>

            <p className="mt-5 text-[10px] font-bold tracking-[3px] text-blue-200">
              WINTER OLYMPIAD 2026
            </p>

            <h1 className="mt-2 text-2xl font-bold">Boshqaruv paneli</h1>

            <p className="mt-2 text-sm text-blue-100/70">
              Administrator tizimiga kirish
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5 p-7">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Admin paroli
              </label>

              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Parolni kiriting"
                autoComplete="current-password"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            {loginError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#142746] text-sm font-bold text-white transition hover:bg-[#203b63] disabled:opacity-60"
            >
              {loginLoading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Tekshirilmoqda...
                </>
              ) : (
                "Tizimga kirish"
              )}
            </button>

            <p className="text-center text-xs text-slate-400">
              Ruxsatsiz kirish taqiqlanadi.
            </p>
          </form>
        </div>
      </main>
    );
  }

  // ==========================================
  // MAIN LAYOUT
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f3f6fa] text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Menyuni yopish"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#142746] text-white transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="border-b border-white/10 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <ShieldCheck size={25} />
            </div>

            <div>
              <p className="text-xs font-bold tracking-wide">WINTER OLYMPIAD</p>
              <p className="mt-1 text-[10px] text-blue-200/70">
                ADMINISTRATION 2026
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[2px] text-blue-200/50">
            Asosiy menyu
          </p>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                    active
                      ? "bg-white text-[#142746] shadow-lg"
                      : "text-blue-100/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  {item.label}

                  {active && <ChevronRight size={16} className="ml-auto" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <p className="text-xs font-semibold text-emerald-200">
                Tizim faol
              </p>
            </div>

            <p className="mt-2 text-[11px] leading-5 text-blue-100/60">
              WINTER OLYMPIAD 2026 boshqaruv tizimi.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-blue-100/80 transition hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut size={18} />
            Tizimdan chiqish
          </button>
        </div>
      </aside>

      {/* CONTENT */}

      <div className="min-h-screen lg:ml-[260px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[1.5px] text-slate-400">
                Administrator /{" "}
                {navItems.find((item) => item.id === activePage)?.label}
              </p>

              <h1 className="mt-0.5 text-base font-bold text-slate-900">
                {navItems.find((item) => item.id === activePage)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={refreshAll}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 sm:px-4 sm:text-sm"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Yangilash</span>
            </button>

            <div className="hidden h-9 w-px bg-slate-200 sm:block" />

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#142746] text-white">
                <UserRound size={19} />
              </div>

              <div className="hidden sm:block">
                <p className="text-xs font-bold text-slate-800">
                  Administrator
                </p>
                <p className="text-[10px] text-slate-400">Boshqaruv</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] space-y-7 p-4 sm:p-7">
          {pageError && (
            <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} />
              {pageError}
            </div>
          )}

          {/* =====================================
              DASHBOARD
          ===================================== */}

          {activePage === "dashboard" && (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-[#142746] p-6 text-white shadow-lg sm:p-8">
                <div className="relative z-10 max-w-2xl">
                  <p className="text-[10px] font-bold tracking-[3px] text-blue-200">
                    WINTER OLYMPIAD 2026
                  </p>

                  <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                    Boshqaruv markazi
                  </h2>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
                    Olimpiada ishtirokchilari, test holatlari, natijalar va
                    monitoring ma'lumotlarini yagona tizimda boshqaring.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate("students")}
                      className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#142746] hover:bg-blue-50"
                    >
                      O'quvchilarni ko'rish
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate("monitoring")}
                      className="rounded-xl border border-white/25 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                    >
                      Monitoring
                    </button>
                  </div>
                </div>

                <div className="pointer-events-none absolute -right-8 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
                <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full border-[25px] border-white/5" />
              </div>

              <SectionHeading
                title="Umumiy ko'rsatkichlar"
                description="Olimpiada bo'yicha joriy statistika."
              />

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Jami o'quvchilar"
                  value={totalStudents}
                  subtitle="Ro'yxatdan o'tganlar"
                  icon={Users}
                  tone="blue"
                />

                <StatCard
                  title="Test topshirgan"
                  value={completedStudents}
                  subtitle="Natijasi saqlangan"
                  icon={CheckCircle2}
                  tone="green"
                />

                <StatCard
                  title="Jarayonda"
                  value={inProgressStudents}
                  subtitle="Test vaqti davom etmoqda"
                  icon={Clock3}
                  tone="blue"
                />

                <StatCard
                  title="Vaqti tugagan"
                  value={expiredStudents}
                  subtitle="Natija yuborilmagan"
                  icon={AlertCircle}
                  tone="red"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Boshlamagan"
                  value={notStartedStudents}
                  subtitle="Test sessiyasi yo'q"
                  icon={Clock3}
                  tone="amber"
                />

                <StatCard
                  title="Jami natijalar"
                  value={totalTests}
                  subtitle="Saqlangan testlar"
                  icon={Trophy}
                  tone="navy"
                />

                <StatCard
                  title="O'rtacha natija"
                  value={`${averageScore}%`}
                  subtitle="To'g'ri javoblar ulushi"
                  icon={BookOpen}
                  tone="green"
                />

                <StatCard
                  title="Monitoring qaydlari"
                  value={monitoringEvents.length}
                  subtitle="Brauzer hodisalari"
                  icon={Activity}
                  tone="amber"
                />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <SectionHeading
                    title="Ishtirok ko'rsatkichi"
                    description="Testni topshirgan o'quvchilar ulushi."
                  />

                  <div className="flex items-end justify-between">
                    <p className="text-5xl font-bold tracking-tight text-slate-900">
                      {participationRate}
                      <span className="text-2xl text-slate-400">%</span>
                    </p>

                    <p className="text-sm text-slate-500">
                      {completedStudents} / {totalStudents} nafar
                    </p>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${participationRate}%` }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <p className="text-emerald-700">
                      Topshirgan: {completedStudents}
                    </p>
                    <p className="text-red-600">
                      Vaqti tugagan: {expiredStudents}
                    </p>
                    <p className="text-blue-700">
                      Jarayonda: {inProgressStudents}
                    </p>
                    <p className="text-slate-500">
                      Boshlamagan: {notStartedStudents}
                    </p>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <SectionHeading
                    title="Test natijalari"
                    description="Barcha saqlangan natijalar yig'indisi."
                  />

                  <p className="text-5xl font-bold text-slate-900">
                    {averageScore}%
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    To'g'ri javoblar ulushi
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-xl font-bold text-emerald-700">
                        {totalCorrect}
                      </p>
                      <p className="mt-1 text-[11px] text-emerald-700">
                        To'g'ri
                      </p>
                    </div>

                    <div className="rounded-xl bg-red-50 p-3">
                      <p className="text-xl font-bold text-red-700">
                        {totalWrong}
                      </p>
                      <p className="mt-1 text-[11px] text-red-700">Noto'g'ri</p>
                    </div>

                    <div className="rounded-xl bg-slate-100 p-3">
                      <p className="text-xl font-bold text-slate-700">
                        {totalUnanswered}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Javobsiz
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <SectionHeading
                  title="Sinflar kesimida ishtirok"
                  description="Olimpiada guruhlari bo'yicha statistika."
                />

                <div className="grid gap-4 lg:grid-cols-3">
                  {groupStatistics.map((group) => (
                    <div
                      key={group.name}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex items-center gap-2">
                        <GraduationCap size={19} className="text-blue-700" />
                        <p className="text-sm font-bold text-slate-800">
                          {group.name}
                        </p>
                      </div>

                      <p className="mt-4 text-3xl font-bold text-slate-900">
                        {group.percentage}%
                      </p>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${group.percentage}%` }}
                        />
                      </div>

                      <div className="mt-3 flex justify-between text-xs text-slate-500">
                        <span>{group.completed} topshirgan</span>
                        <span>{group.total} jami</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <SectionHeading
                  title="So'nggi monitoring hodisalari"
                  description="Brauzer sahifasi va oynasi holatidagi o'zgarishlar."
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("monitoring")}
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      Barchasini ko'rish
                    </button>
                  }
                />

                {monitoringEvents.length ? (
                  <div className="space-y-2">
                    {monitoringEvents.slice(0, 5).map((event) => (
                      <div
                        key={event.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {event.student?.full_name || "Noma'lum o'quvchi"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {getEventName(event.event_type)} ·{" "}
                            {formatDate(event.created_at)}
                          </p>
                        </div>

                        <span className="text-xs text-slate-500">
                          {formatDuration(event.at_seconds)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="Monitoring qaydlari mavjud emas." />
                )}

                <p className="mt-4 text-xs leading-5 text-slate-400">
                  Monitoring qaydlari brauzer holati o'zgarganini bildiradi.
                  Ular qoidabuzarlik yoki sun'iy intellektdan foydalanilganining
                  mustaqil isboti emas.
                </p>
              </section>
            </>
          )}

          {/* =====================================
              STUDENTS
          ===================================== */}

          {activePage === "students" && (
            <section>
              <SectionHeading
                title="O'quvchilar ro'yxati"
                description={`${filteredStudents.length} nafar o'quvchi ko'rsatilmoqda.`}
              />

              <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Jami"
                  value={totalStudents}
                  subtitle="Ro'yxatdan o'tgan"
                  icon={Users}
                />
                <StatCard
                  title="Topshirgan"
                  value={completedStudents}
                  subtitle="Natijasi mavjud"
                  icon={CheckCircle2}
                  tone="green"
                />
                <StatCard
                  title="Vaqti tugagan"
                  value={expiredStudents}
                  subtitle="Natija yuborilmagan"
                  icon={AlertCircle}
                  tone="red"
                />
                <StatCard
                  title="Jarayonda"
                  value={inProgressStudents}
                  subtitle="Test davom etmoqda"
                  icon={Clock3}
                  tone="blue"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Ism, telefon yoki sinf bo'yicha qidirish..."
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <select
                      value={gradeFilter}
                      onChange={(event) => setGradeFilter(event.target.value)}
                      className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="all">Barcha sinflar</option>
                      {Array.from({ length: 11 }, (_, index) => index + 1).map(
                        (grade) => (
                          <option key={grade} value={String(grade)}>
                            {grade}-sinf
                          </option>
                        ),
                      )}
                    </select>

                    <select
                      value={testFilter}
                      onChange={(event) => setTestFilter(event.target.value)}
                      className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="all">Barcha holatlar</option>
                      <option value="submitted">Topshirgan</option>
                      <option value="expired">Vaqti tugagan</option>
                      <option value="in_progress">Jarayonda</option>
                      <option value="not_started">Boshlamagan</option>
                    </select>
                  </div>
                </div>

                {loading ? (
                  <div className="flex flex-col items-center py-20 text-slate-400">
                    <LoaderCircle
                      size={30}
                      className="animate-spin text-blue-600"
                    />
                    <p className="mt-3 text-sm">Yuklanmoqda...</p>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <EmptyState title="O'quvchilar topilmadi." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[950px] text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-4">№</th>
                          <th className="px-5 py-4">O'quvchi</th>
                          <th className="px-5 py-4">Sinf</th>
                          <th className="px-5 py-4">Telefon</th>
                          <th className="px-5 py-4">Testlar</th>
                          <th className="px-5 py-4">Holat</th>
                          <th className="px-5 py-4">Ro'yxatdan o'tgan</th>
                          <th className="px-5 py-4" />
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((student, index) => (
                          <tr
                            key={student.id}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-4 text-xs text-slate-400">
                              {index + 1}
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-sm font-bold text-slate-800">
                                {student.full_name}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-400">
                                ID: {student.id}
                              </p>
                            </td>

                            <td className="px-5 py-4 text-sm font-semibold">
                              {student.grade}-sinf
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-500">
                              {student.phone || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-500">
                              {student.test_results?.length || 0}
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge status={student.test_status} />
                            </td>

                            <td className="px-5 py-4 text-xs text-slate-500">
                              {formatDate(student.created_at)}
                            </td>

                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => openStudent(student.id)}
                                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                title="Batafsil ko'rish"
                              >
                                <ChevronRight size={17} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* =====================================
              MONITORING
          ===================================== */}

          {activePage === "monitoring" && (
            <section>
              <SectionHeading
                title="Test monitoringi"
                description="O'quvchilar brauzeridagi sahifa va oyna holati qaydlari."
              />

              <div className="mb-5 grid gap-4 sm:grid-cols-3">
                <StatCard
                  title="Jami qaydlar"
                  value={monitoringEvents.length}
                  subtitle="Barcha hodisalar"
                  icon={Activity}
                />

                <StatCard
                  title="Sahifadan chiqish"
                  value={
                    monitoringEvents.filter(
                      (event) => event.event_type === "tab_hidden",
                    ).length
                  }
                  subtitle="Tab yashirilgan"
                  icon={AlertCircle}
                  tone="amber"
                />

                <StatCard
                  title="Oyna fokusidan chiqish"
                  value={
                    monitoringEvents.filter(
                      (event) => event.event_type === "window_blur",
                    ).length
                  }
                  subtitle="Oyna fokusni yo'qotgan"
                  icon={Clock3}
                  tone="blue"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {monitoringError ? (
                  <div className="p-5 text-sm text-red-600">
                    {monitoringError}
                  </div>
                ) : monitoringEvents.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-4">O'quvchi</th>
                          <th className="px-5 py-4">Sinf</th>
                          <th className="px-5 py-4">Hodisa</th>
                          <th className="px-5 py-4">Test vaqti</th>
                          <th className="px-5 py-4">Qayd vaqti</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {monitoringEvents.map((event) => (
                          <tr key={event.id}>
                            <td className="px-5 py-4 text-sm font-semibold">
                              {event.student?.full_name || "Noma'lum o'quvchi"}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-500">
                              {event.student?.grade
                                ? `${event.student.grade}-sinf`
                                : "—"}
                            </td>

                            <td className="px-5 py-4">
                              <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                                {getEventName(event.event_type)}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-xs text-slate-500">
                              {formatDuration(event.at_seconds)}
                            </td>

                            <td className="px-5 py-4 text-xs text-slate-500">
                              {formatDate(event.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="Monitoring qaydlari mavjud emas." />
                )}
              </div>

              <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs leading-6 text-amber-800">
                Eslatma: ushbu qaydlar faqat brauzer sahifasi yoki oynasi holati
                o'zgarganini bildiradi. Ular qoidabuzarlik yoki sun'iy
                intellektdan foydalanilganining mustaqil isboti emas.
              </div>
            </section>
          )}

          {/* =====================================
              RESULTS
          ===================================== */}

          {activePage === "results" && (
            <section>
              <SectionHeading
                title="Olimpiada natijalari"
                description="Saqlangan test natijalari va fanlar kesimidagi ko'rsatkichlar."
              />

              <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Jami urinishlar"
                  value={totalTests}
                  subtitle="Test natijalari"
                  icon={BookOpen}
                />

                <StatCard
                  title="To'g'ri javoblar"
                  value={totalCorrect}
                  subtitle="Barcha testlar bo'yicha"
                  icon={CheckCircle2}
                  tone="green"
                />

                <StatCard
                  title="Noto'g'ri javoblar"
                  value={totalWrong}
                  subtitle="Barcha testlar bo'yicha"
                  icon={XCircle}
                  tone="red"
                />

                <StatCard
                  title="O'rtacha natija"
                  value={`${averageScore}%`}
                  subtitle="To'g'ri javoblar ulushi"
                  icon={Trophy}
                  tone="navy"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5">
                  <h3 className="font-bold text-slate-900">
                    Fanlar kesimida natijalar
                  </h3>
                </div>

                {subjectStatistics.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-4">Fan</th>
                          <th className="px-5 py-4">Testlar soni</th>
                          <th className="px-5 py-4">To'g'ri javoblar</th>
                          <th className="px-5 py-4">Savollar</th>
                          <th className="px-5 py-4">Foiz</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {subjectStatistics.map((subject) => (
                          <tr key={subject.name}>
                            <td className="px-5 py-4 text-sm font-semibold">
                              {subject.name}
                            </td>
                            <td className="px-5 py-4 text-sm text-slate-500">
                              {subject.tests}
                            </td>
                            <td className="px-5 py-4 text-sm text-slate-500">
                              {subject.correct}
                            </td>
                            <td className="px-5 py-4 text-sm text-slate-500">
                              {subject.questions}
                            </td>
                            <td className="px-5 py-4 text-sm font-bold text-blue-700">
                              {subject.percentage}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="Hozircha natijalar mavjud emas." />
                )}
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5">
                  <h3 className="font-bold text-slate-900">
                    O'quvchilar natijalari
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Batafsil natijalarni ko'rish uchun o'quvchini tanlang.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {students
                    .filter(
                      (student) => (student.test_results || []).length > 0,
                    )
                    .map((student) => (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => openStudent(student.id)}
                        className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {student.full_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {student.grade}-sinf · {student.test_results.length}{" "}
                            ta test
                          </p>
                        </div>

                        <ChevronRight size={18} className="text-slate-400" />
                      </button>
                    ))}

                  {!students.some(
                    (student) => (student.test_results || []).length > 0,
                  ) && <EmptyState title="Hozircha test natijalari yo'q." />}
                </div>
              </div>
            </section>
          )}

          <footer className="border-t border-slate-200 pt-5 text-center text-[11px] text-slate-400">
            WINTER OLYMPIAD 2026 · Administrator boshqaruv tizimi
          </footer>
        </main>
      </div>

      {/* =====================================
          STUDENT DETAIL MODAL
      ===================================== */}

      {(detailLoading || selectedStudent || detailError) && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
          <div className="mx-auto my-4 max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <UserRound size={21} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">O'quvchi profili</h3>
                  <p className="text-xs text-slate-400">Batafsil ma'lumotlar</p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeStudent}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex flex-col items-center py-24 text-slate-400">
                <LoaderCircle
                  size={32}
                  className="animate-spin text-blue-600"
                />
                <p className="mt-3 text-sm">Ma'lumotlar yuklanmoqda...</p>
              </div>
            ) : detailError ? (
              <div className="p-10 text-center">
                <AlertCircle size={32} className="mx-auto text-red-500" />
                <p className="mt-3 text-sm text-red-600">{detailError}</p>
              </div>
            ) : selectedStudent ? (
              <div className="space-y-6 p-4 sm:p-6">
                {/* PERSONAL INFO */}

                <section className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#142746] text-white">
                      <GraduationCap size={27} />
                    </div>

                    <div>
                      <h4 className="text-lg font-bold text-slate-900">
                        {selectedStudent.full_name}
                      </h4>
                      <p className="mt-1 text-sm text-slate-500">
                        {selectedStudent.grade}-sinf o'quvchisi
                      </p>
                    </div>

                    <div className="ml-auto">
                      <StatusBadge status={selectedStudent.test_status} />
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-400">Telefon raqami</p>
                      <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                        <Phone size={15} className="text-slate-400" />
                        {selectedStudent.phone || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Ro'yxatdan o'tgan
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatDate(selectedStudent.created_at)}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-xs text-slate-400">O'quvchi ID</p>
                      <p className="mt-1 break-all font-mono text-xs text-slate-500">
                        {selectedStudent.id}
                      </p>
                    </div>
                  </div>

                  {selectedStudent.test_session && (
                    <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-400">
                          Test boshlangan vaqt
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          {formatDate(selectedStudent.test_session.started_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Test tugash muddati
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          {formatDate(selectedStudent.test_session.expires_at)}
                        </p>
                      </div>
                    </div>
                  )}
                </section>

                {/* MONITORING */}

                <section className="rounded-2xl border border-slate-200 p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                      <Activity size={21} />
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900">
                        Test monitoringi
                      </h4>
                      <p className="text-xs text-slate-400">
                        {selectedStudent.monitoring_events?.length || 0} ta qayd
                      </p>
                    </div>
                  </div>

                  {selectedStudent.monitoring_events?.length ? (
                    <div className="space-y-2">
                      {selectedStudent.monitoring_events.map((event) => (
                        <div
                          key={event.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {getEventName(event.event_type)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {formatDate(event.created_at)}
                            </p>
                          </div>

                          <span className="text-xs text-slate-500">
                            {formatDuration(event.at_seconds)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState title="Monitoring qaydlari mavjud emas." />
                  )}

                  <p className="mt-3 text-xs leading-5 text-slate-400">
                    Ushbu qaydlar brauzer holati o'zgarishlarini bildiradi,
                    qoidabuzarlikning mustaqil isboti emas.
                  </p>
                </section>

                {/* RESULTS */}

                <section>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                      <Trophy size={21} />
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900">
                        Test natijalari
                      </h4>
                      <p className="text-xs text-slate-400">
                        {selectedStudent.test_results?.length || 0} ta natija
                      </p>
                    </div>
                  </div>

                  {selectedStudent.test_results?.length ? (
                    <div className="space-y-4">
                      {selectedStudent.test_results.map((result) => (
                        <div
                          key={result.id}
                          className="overflow-hidden rounded-2xl border border-slate-200"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4">
                            <div>
                              <p className="font-bold">
                                {result.subjects?.name || "Fan"}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {formatDate(result.created_at)}
                              </p>
                            </div>

                            <span className="rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">
                              {result.correct_answers}/{result.total_questions}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
                            <div className="rounded-xl bg-emerald-50 p-3">
                              <CheckCircle2
                                size={18}
                                className="text-emerald-700"
                              />
                              <p className="mt-2 text-xl font-bold text-emerald-700">
                                {result.correct_answers}
                              </p>
                              <p className="text-xs text-emerald-700">
                                To'g'ri
                              </p>
                            </div>

                            <div className="rounded-xl bg-red-50 p-3">
                              <XCircle size={18} className="text-red-700" />
                              <p className="mt-2 text-xl font-bold text-red-700">
                                {result.wrong_answers}
                              </p>
                              <p className="text-xs text-red-700">Noto'g'ri</p>
                            </div>

                            <div className="rounded-xl bg-slate-100 p-3">
                              <MinusCircle
                                size={18}
                                className="text-slate-600"
                              />
                              <p className="mt-2 text-xl font-bold text-slate-700">
                                {result.unanswered}
                              </p>
                              <p className="text-xs text-slate-600">Javobsiz</p>
                            </div>

                            <div className="rounded-xl bg-blue-50 p-3">
                              <Clock3 size={18} className="text-blue-700" />
                              <p className="mt-2 text-sm font-bold text-blue-700">
                                {formatDuration(result.duration_seconds)}
                              </p>
                              <p className="text-xs text-blue-700">
                                Sarflangan vaqt
                              </p>
                            </div>
                          </div>

                          {result.test_answers?.length > 0 && (
                            <details className="border-t border-slate-100">
                              <summary className="cursor-pointer px-4 py-4 text-sm font-semibold text-blue-700 hover:bg-slate-50">
                                Savollar va javoblarni ko'rish (
                                {result.test_answers.length})
                              </summary>

                              <div className="space-y-3 p-4">
                                {[...result.test_answers]
                                  .sort(
                                    (a, b) =>
                                      a.question_number - b.question_number,
                                  )
                                  .map((answer) => (
                                    <div
                                      key={answer.id}
                                      className="rounded-xl border border-slate-200 p-4"
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                          <p className="mb-2 text-xs font-bold text-slate-400">
                                            {answer.question_number}-SAVOL
                                          </p>

                                          <div className="overflow-x-auto text-sm font-semibold leading-7">
                                            <MathText
                                              text={answer.question_text}
                                            />
                                          </div>
                                        </div>

                                        {answer.is_correct ? (
                                          <CheckCircle2
                                            size={19}
                                            className="shrink-0 text-emerald-600"
                                          />
                                        ) : (
                                          <XCircle
                                            size={19}
                                            className="shrink-0 text-red-500"
                                          />
                                        )}
                                      </div>

                                      <div className="mt-3 space-y-2">
                                        {answer.options?.map(
                                          (option, index) => {
                                            const correct =
                                              index === answer.correct_answer;

                                            const selected =
                                              index === answer.selected_answer;

                                            return (
                                              <div
                                                key={index}
                                                className={`rounded-lg border p-3 text-xs ${
                                                  correct
                                                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                                    : selected
                                                      ? "border-red-200 bg-red-50 text-red-700"
                                                      : "border-slate-100 bg-slate-50 text-slate-600"
                                                }`}
                                              >
                                                <span className="mr-1 font-bold">
                                                  {String.fromCharCode(
                                                    65 + index,
                                                  )}
                                                  .
                                                </span>

                                                <MathText text={option} />

                                                {correct && " — To'g'ri javob"}

                                                {selected &&
                                                  !correct &&
                                                  " — O'quvchi javobi"}
                                              </div>
                                            );
                                          },
                                        )}

                                        {answer.selected_answer === null && (
                                          <p className="text-xs text-slate-400">
                                            Javob berilmagan.
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </details>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                      <BookOpen size={30} className="mx-auto text-slate-300" />
                      <p className="mt-3 text-sm font-semibold text-slate-600">
                        Test natijalari mavjud emas.
                      </p>
                    </div>
                  )}
                </section>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}