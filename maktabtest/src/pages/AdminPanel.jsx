import katex from "katex";
import "katex/dist/katex.min.css";

import { useEffect, useMemo, useState } from "react";

import {
  ShieldCheck,
  Users,
  Search,
  LogOut,
  UserRound,
  Clock,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ChevronLeft,
  LoaderCircle,
  AlertCircle,
  Trophy,
  BookOpen,
  RefreshCw,
  Delete,
  LockKeyhole,
  ChartNoAxesColumnIncreasing,
  Activity,
  Eye,
  EyeOff,
  GraduationCap,
} from "lucide-react";

// ==========================================
// API SOZLAMALARI
// ==========================================

const BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
const API_URL = BASE_URL ? `${BASE_URL}/api/admin` : "";

const PIN_LENGTH = 6;

// ==========================================
// MATEMATIK FORMULALAR
// ==========================================

function MathText({ text }) {
  if (text === undefined || text === null || text === "") {
    return null;
  }

  const content = String(text);

  const parts = content.split(
    /(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g,
  );

  return (
    <span className="math-text">
      {parts.map((part, index) => {
        const isDisplay =
          (part.startsWith("\\[") && part.endsWith("\\]")) ||
          (part.startsWith("$$") && part.endsWith("$$"));

        const isInline =
          (part.startsWith("\\(") && part.endsWith("\\)")) ||
          (part.startsWith("$") &&
            part.endsWith("$") &&
            !part.startsWith("$$"));

        if (isDisplay || isInline) {
          const math = isDisplay
            ? part.slice(2, -2)
            : part.startsWith("\\(")
              ? part.slice(2, -2)
              : part.slice(1, -1);

          try {
            const html = katex.renderToString(math, {
              throwOnError: false,
              strict: "ignore",
              displayMode: isDisplay,
              output: "html",
            });

            return isDisplay ? (
              <div
                key={index}
                className="my-3 w-full overflow-x-auto overflow-y-hidden py-1 text-center"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : (
              <span
                key={index}
                className="inline-block align-middle"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch (error) {
            console.error("KaTeX error:", error);
            return <span key={index}>{part}</span>;
          }
        }

        return (
          <span key={index} className="whitespace-pre-wrap">
            {part}
          </span>
        );
      })}
    </span>
  );
}

// ==========================================
// STATISTIKA KARTASI
// ==========================================

function StatCard({ title, value, subtitle, icon: Icon, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
    red: "bg-red-50 text-red-600",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{title}</p>

        <div className={`rounded-xl p-3 ${colors[color] || colors.blue}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">{value}</p>

      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

// ==========================================
// ASOSIY ADMIN PANEL
// ==========================================

export default function AdminPanel() {
  // ----------------------------------------
  // STATE
  // ----------------------------------------

  const [token, setToken] = useState(
    () => sessionStorage.getItem("adminToken") || "",
  );

  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [students, setStudents] = useState([]);
  const [monitoringEvents, setMonitoringEvents] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [monitoringError, setMonitoringError] = useState("");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // ----------------------------------------
  // PIN-KOD FUNKSIYALARI
  // ----------------------------------------

  const addDigit = (digit) => {
    if (loginLoading || password.length >= PIN_LENGTH) return;

    setPassword((prev) => prev + digit);
    setLoginError("");
  };

  const deleteDigit = () => {
    if (loginLoading) return;

    setPassword((prev) => prev.slice(0, -1));
    setLoginError("");
  };

  const clearPin = () => {
    if (loginLoading) return;

    setPassword("");
    setLoginError("");
  };

  // ----------------------------------------
  // ADMIN LOGIN
  // ----------------------------------------

  const handleLogin = async (e) => {
    e.preventDefault();

    if (password.length !== PIN_LENGTH) {
      setLoginError("6 xonali PIN-kodni to'liq kiriting!");
      return;
    }

    setLoginError("");
    setLoginLoading(true);

    try {
      if (!API_URL) {
        throw new Error(
          "Backend manzili topilmadi. VITE_API_URL sozlamasini tekshiring.",
        );
      }

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success || !data?.token) {
        throw new Error(data?.message || "Tizimga kirishda xatolik!");
      }

      sessionStorage.setItem("adminToken", data.token);
      setToken(data.token);
      setPassword("");
    } catch (error) {
      console.error("ADMIN LOGIN ERROR:", error);
      setLoginError(error.message || "Server bilan bog'lanib bo'lmadi.");
      setPassword("");
    } finally {
      setLoginLoading(false);
    }
  };

  // ----------------------------------------
  // ADMIN API
  // ----------------------------------------

  const adminFetch = async (url) => {
    if (!API_URL) {
      throw new Error("Backend manzili topilmadi!");
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json().catch(() => null);

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("adminToken");
      setToken("");
      throw new Error("Sessiya tugadi. Qayta tizimga kiring!");
    }

    if (!response.ok || !data?.success) {
      throw new Error(data?.message || "Ma'lumotlarni olishda xatolik!");
    }

    return data;
  };

  // ----------------------------------------
  // O'QUVCHILAR VA MONITORINGNI YUKLASH
  // ----------------------------------------

  const loadStudents = async () => {
    if (!token) return;

    setLoading(true);
    setPageError("");

    try {
      const data = await adminFetch(`${API_URL}/students`);
      setStudents(data.students || []);
    } catch (error) {
      console.error("LOAD STUDENTS ERROR:", error);
      setPageError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadMonitoring = async () => {
    if (!token) return;

    setMonitoringError("");

    try {
      const data = await adminFetch(`${API_URL}/monitoring`);
      setMonitoringEvents(data.events || []);
    } catch (error) {
      console.error("LOAD MONITORING ERROR:", error);
      setMonitoringError(error.message);
    }
  };

  const refreshAll = async () => {
    await Promise.all([loadStudents(), loadMonitoring()]);
  };

  useEffect(() => {
    if (token) {
      refreshAll();
    }
  }, [token]);

  // ----------------------------------------
  // O'QUVCHI MA'LUMOTLARINI OCHISH
  // ----------------------------------------

  const openStudent = async (id) => {
    setSelectedStudent(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const data = await adminFetch(`${API_URL}/students/${id}`);
      setSelectedStudent(data.student);
    } catch (error) {
      console.error("STUDENT DETAIL ERROR:", error);
      setDetailError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  // ----------------------------------------
  // QIDIRUV
  // ----------------------------------------

  const filteredStudents = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return students;

    return students.filter((student) => {
      return (
        student.full_name?.toLowerCase().includes(value) ||
        student.phone?.toLowerCase().includes(value) ||
        String(student.grade).includes(value)
      );
    });
  }, [students, search]);

  // ==========================================
  // UMUMIY STATISTIKA
  // ==========================================

  const allResults = useMemo(
    () => students.flatMap((student) => student.test_results || []),
    [students],
  );

  const totalStudents = students.length;
  const totalTests = allResults.length;

  const completedStudents = students.filter(
    (student) => (student.test_results || []).length > 0,
  ).length;

  const notStartedStudents = totalStudents - completedStudents;

  const participationRate =
    totalStudents > 0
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

  const averageScore =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  // ----------------------------------------
  // SINFLAR GURUHLARI
  // ----------------------------------------

  const gradeGroups = [
    { name: "1–4-sinflar", min: 1, max: 4 },
    { name: "5–8-sinflar", min: 5, max: 8 },
    { name: "9–11-sinflar", min: 9, max: 11 },
  ];

  const groupStatistics = gradeGroups.map((group) => {
    const groupStudents = students.filter((student) => {
      const grade = Number(student.grade);
      return grade >= group.min && grade <= group.max;
    });

    const groupCompleted = groupStudents.filter(
      (student) => (student.test_results || []).length > 0,
    ).length;

    return {
      ...group,
      total: groupStudents.length,
      completed: groupCompleted,
      notStarted: groupStudents.length - groupCompleted,
      percentage:
        groupStudents.length > 0
          ? Math.round((groupCompleted / groupStudents.length) * 100)
          : 0,
    };
  });

  // ----------------------------------------
  // FANLAR BO'YICHA STATISTIKA
  // ----------------------------------------

  const subjectStatistics = Object.values(
    allResults.reduce((acc, result) => {
      const subjectName = result.subjects?.name || "Noma'lum fan";

      if (!acc[subjectName]) {
        acc[subjectName] = {
          name: subjectName,
          tests: 0,
          correct: 0,
          questions: 0,
        };
      }

      acc[subjectName].tests += 1;
      acc[subjectName].correct += Number(result.correct_answers) || 0;
      acc[subjectName].questions += Number(result.total_questions) || 0;

      return acc;
    }, {}),
  ).map((subject) => ({
    ...subject,
    percentage:
      subject.questions > 0
        ? Math.round((subject.correct / subject.questions) * 100)
        : 0,
  }));

  // ----------------------------------------
  // MONITORING STATISTIKASI
  // ----------------------------------------

  const monitoringCount = monitoringEvents.length;

  const hiddenTabCount = monitoringEvents.filter(
    (event) => event.event_type === "tab_hidden",
  ).length;

  const windowBlurCount = monitoringEvents.filter(
    (event) => event.event_type === "window_blur",
  ).length;

  // ----------------------------------------
  // FORMAT FUNKSIYALARI
  // ----------------------------------------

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
    if (seconds === undefined || seconds === null) return "—";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes} daqiqa ${remainingSeconds} soniya`;
  };

  const getEventName = (type) => {
    const names = {
      tab_hidden: "Sahifadan chiqildi",
      tab_visible: "Sahifaga qaytildi",
      window_blur: "Oyna fokusdan chiqdi",
      window_focus: "Oyna fokusga qaytdi",
    };

    return names[type] || type || "Noma'lum hodisa";
  };

  const getEventColor = (type) => {
    if (type === "tab_hidden" || type === "window_blur") {
      return "bg-amber-50 text-amber-700";
    }

    return "bg-blue-50 text-blue-700";
  };

  // ----------------------------------------
  // LOGOUT
  // ----------------------------------------

  const logout = () => {
    sessionStorage.removeItem("adminToken");

    setToken("");
    setPassword("");
    setStudents([]);
    setMonitoringEvents([]);
    setSelectedStudent(null);
    setSearch("");
    setPageError("");
    setMonitoringError("");
    setDetailError("");
  };

  // ==========================================
  // LOGIN EKRANI
  // ==========================================

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-8">
        <div className="w-full max-w-[420px] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_20px_70px_rgba(15,23,42,0.09)]">
          <div className="px-7 pb-5 pt-8 text-center sm:px-9">
            <div className="mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-2xl bg-[#172b50] text-white shadow-lg shadow-blue-900/15">
              <ShieldCheck size={34} strokeWidth={1.8} />
            </div>

            <p className="mt-6 text-[11px] font-bold uppercase tracking-[3px] text-blue-600">
              QISHKI OLIMPIADA
            </p>

            <h1 className="mt-2 text-[27px] font-bold tracking-tight text-slate-900">
              Admin panel
            </h1>

            <p className="mx-auto mt-2 max-w-[270px] text-sm leading-6 text-slate-500">
              Boshqaruv tizimiga kirish uchun maxfiy PIN-kodni kiriting.
            </p>
          </div>

          <form onSubmit={handleLogin} className="px-7 pb-8 sm:px-9">
            <div className="hidden md:block">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Admin PIN-kodi
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={password}
                  onChange={(e) => {
                    setPassword(
                      e.target.value.replace(/\D/g, "").slice(0, PIN_LENGTH),
                    );
                    setLoginError("");
                  }}
                  placeholder="6 xonali PIN-kodni kiriting"
                  disabled={loginLoading}
                  className="h-[54px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-base font-semibold tracking-[5px] text-slate-800 outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <p className="mt-2 text-xs text-slate-400">
                PIN-kodni kompyuter klaviaturasi orqali kiriting.
              </p>
            </div>

            <div className="md:hidden">
              <div className="mb-6 text-center">
                <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  PIN-KOD
                </p>

                <div className="flex justify-center gap-3">
                  {Array.from({ length: PIN_LENGTH }).map((_, index) => (
                    <div
                      key={index}
                      className={`flex h-12 w-11 items-center justify-center rounded-xl border ${
                        password.length > index
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      {password.length > index && (
                        <div className="h-3 w-3 rounded-full bg-blue-600" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mx-auto grid max-w-[290px] grid-cols-3 gap-3">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => addDigit(digit)}
                    disabled={loginLoading || password.length >= PIN_LENGTH}
                    className="flex h-[58px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-xl font-semibold text-slate-800 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 active:scale-95 disabled:opacity-40"
                  >
                    {digit}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={clearPin}
                  disabled={loginLoading || password.length === 0}
                  className="flex h-[58px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-[10px] font-bold tracking-wide text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  TOZALASH
                </button>

                <button
                  type="button"
                  onClick={() => addDigit("0")}
                  disabled={loginLoading || password.length >= PIN_LENGTH}
                  className="flex h-[58px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-xl font-semibold text-slate-800 shadow-sm hover:border-blue-400 hover:bg-blue-50 active:scale-95 disabled:opacity-40"
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={deleteDigit}
                  disabled={loginLoading || password.length === 0}
                  className="flex h-[58px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  <Delete size={22} />
                </button>
              </div>
            </div>

            {loginError && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3.5 text-sm text-red-600">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading || password.length !== PIN_LENGTH}
              className="mt-7 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#172b50] text-sm font-bold text-white shadow-lg shadow-blue-900/10 transition hover:bg-[#223c6c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loginLoading ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Tekshirilmoqda...
                </>
              ) : (
                <>
                  <ShieldCheck size={19} />
                  TIZIMGA KIRISH
                </>
              )}
            </button>
          </form>

          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-center">
            <p className="text-[10px] font-semibold tracking-[1.5px] text-slate-400">
              QISHKI OLIMPIADA
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Administrator boshqaruv tizimi
            </p>
          </div>
        </div>
      </main>
    );
  }

  // ==========================================
  // ASOSIY ADMIN PANEL
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-800">
      {/* HEADER */}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#172b50] text-white">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h1 className="text-base font-bold text-slate-900">
                QISHKI OLIMPIADA
              </h1>
              <p className="text-xs text-slate-500">Administrator paneli</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={17} />
            Chiqish
          </button>
        </div>
      </header>

      {/* DASHBOARD */}

      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8">
        {/* SAHIFA SARLAVHASI */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Boshqaruv paneli
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Olimpiada ishtirokchilari, natijalar va monitoring ma'lumotlari.
            </p>
          </div>

          <button
            onClick={refreshAll}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Yangilash
          </button>
        </div>

        {/* UMUMIY STATISTIKA */}

        <section className="space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Umumiy statistika
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              WINTER OLYMPIAD 2026 bo'yicha asosiy ko'rsatkichlar.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Jami o'quvchilar"
              value={totalStudents}
              subtitle="Ro'yxatdan o'tganlar"
              icon={Users}
              color="blue"
            />

            <StatCard
              title="Test topshirganlar"
              value={completedStudents}
              subtitle="Natijasi mavjud o'quvchilar"
              icon={CheckCircle2}
              color="green"
            />

            <StatCard
              title="Test topshirmaganlar"
              value={notStartedStudents}
              subtitle="Hali natijasi mavjud emas"
              icon={Clock}
              color="amber"
            />

            <StatCard
              title="Jami test natijalari"
              value={totalTests}
              subtitle="Saqlangan natijalar"
              icon={Trophy}
              color="purple"
            />
          </div>

          {/* ISHTIROK VA NATIJALAR */}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="font-bold text-slate-900">
                Olimpiadada ishtirok etish
              </h4>

              <div className="mt-5 flex items-end justify-between">
                <p className="text-4xl font-bold text-slate-900">
                  {participationRate}%
                </p>

                <p className="text-sm text-slate-500">
                  {completedStudents} / {totalStudents} nafar
                </p>
              </div>

              <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${participationRate}%` }}
                />
              </div>

              <p className="mt-3 text-xs text-slate-400">
                Ro'yxatdan o'tgan o'quvchilarning test topshirgan qismi.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="font-bold text-slate-900">
                Umumiy test natijalari
              </h4>

              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-4xl font-bold text-slate-900">
                    {averageScore}%
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    To'g'ri javoblar ulushi
                  </p>
                </div>

                <Trophy size={34} className="text-amber-500" />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-green-50 p-3">
                  <p className="text-xl font-bold text-green-700">
                    {totalCorrect}
                  </p>
                  <p className="text-xs text-green-700">To'g'ri</p>
                </div>

                <div className="rounded-xl bg-red-50 p-3">
                  <p className="text-xl font-bold text-red-700">{totalWrong}</p>
                  <p className="text-xs text-red-700">Noto'g'ri</p>
                </div>

                <div className="rounded-xl bg-slate-100 p-3">
                  <p className="text-xl font-bold text-slate-700">
                    {totalUnanswered}
                  </p>
                  <p className="text-xs text-slate-600">Javobsiz</p>
                </div>
              </div>
            </div>
          </div>

          {/* SINFLAR GURUHLARI */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <GraduationCap size={22} />
              </div>

              <div>
                <h4 className="font-bold text-slate-900">
                  Sinflar kesimida ishtirok
                </h4>
                <p className="mt-1 text-xs text-slate-400">
                  Guruhlar bo'yicha ro'yxatdan o'tish va test natijalari.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-6">
              {groupStatistics.map((group) => (
                <div key={group.name}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800">
                      {group.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {group.completed} / {group.total} nafar ·{" "}
                      {group.percentage}%
                    </p>
                  </div>

                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${group.percentage}%` }}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                    <span>Test topshirgan: {group.completed}</span>
                    <span>Topshirmagan: {group.notStarted}</span>
                    <span>Jami: {group.total}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FANLAR BO'YICHA STATISTIKA */}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h4 className="font-bold text-slate-900">
                Fanlar bo'yicha statistika
              </h4>
              <p className="mt-1 text-xs text-slate-400">
                Har bir fan bo'yicha testlar va to'g'ri javoblar ulushi.
              </p>
            </div>

            {subjectStatistics.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Fan nomi</th>
                      <th className="px-5 py-4">Testlar</th>
                      <th className="px-5 py-4">To'g'ri javoblar</th>
                      <th className="px-5 py-4">Natija</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {subjectStatistics.map((subject) => (
                      <tr key={subject.name}>
                        <td className="px-5 py-4 text-sm font-semibold">
                          {subject.name}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {subject.tests} ta
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {subject.correct} / {subject.questions}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                            {subject.percentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-slate-400">
                Hozircha fanlar bo'yicha natijalar mavjud emas.
              </div>
            )}
          </div>

          {/* MONITORING STATISTIKASI */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                  <Activity size={22} />
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">Test monitoringi</h4>
                  <p className="mt-1 text-xs text-slate-400">
                    Brauzer oynasi va sahifa fokusiga oid qaydlar.
                  </p>
                </div>
              </div>

              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                {monitoringCount} ta hodisa
              </span>
            </div>

            {monitoringError ? (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {monitoringError}
              </p>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-2xl font-bold text-slate-900">
                    {monitoringCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Jami qaydlar</p>
                </div>

                <div className="rounded-xl bg-amber-50 p-4">
                  <p className="text-2xl font-bold text-amber-700">
                    {hiddenTabCount}
                  </p>
                  <p className="mt-1 text-xs text-amber-700">
                    Sahifadan chiqish qaydlari
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-2xl font-bold text-blue-700">
                    {windowBlurCount}
                  </p>
                  <p className="mt-1 text-xs text-blue-700">
                    Oyna fokusdan chiqish qaydlari
                  </p>
                </div>
              </div>
            )}

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Bu qaydlar faqat brauzer oynasi yoki sahifa holati o'zgarganini
              ko'rsatadi. Ular o'z-o'zidan qoidabuzarlik yoki sun'iy
              intellektdan foydalanilganini isbotlamaydi.
            </p>

            {monitoringEvents.length > 0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">O'quvchi</th>
                      <th className="px-4 py-3">Sinf</th>
                      <th className="px-4 py-3">Hodisa</th>
                      <th className="px-4 py-3">Vaqt</th>
                      <th className="px-4 py-3">Sana</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {monitoringEvents.slice(0, 20).map((event) => (
                      <tr key={event.id}>
                        <td className="px-4 py-3 text-sm font-semibold">
                          {event.student?.full_name || "Noma'lum"}
                        </td>

                        <td className="px-4 py-3 text-sm text-slate-500">
                          {event.student?.grade
                            ? `${event.student.grade}-sinf`
                            : "—"}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${getEventColor(
                              event.event_type,
                            )}`}
                          >
                            {getEventName(event.event_type)}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDuration(event.at_seconds)}
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDate(event.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {monitoringEvents.length > 20 && (
                  <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
                    Oxirgi 20 ta hodisa ko'rsatildi. Jami: {monitoringCount}.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* O'QUVCHILAR RO'YXATI */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
            <div>
              <h3 className="font-bold text-slate-900">O'quvchilar ro'yxati</h3>
              <p className="mt-1 text-xs text-slate-500">
                Batafsil ma'lumot olish uchun o'quvchini tanlang.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ism, telefon yoki sinf..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          {pageError && (
            <div className="m-5 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              <AlertCircle size={18} />
              {pageError}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <LoaderCircle size={30} className="animate-spin text-blue-600" />
              <p className="mt-3 text-sm">Ma'lumotlar yuklanmoqda...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Users size={35} className="text-slate-300" />
              <p className="mt-4 font-semibold text-slate-600">
                {students.length === 0
                  ? "Hozircha o'quvchilar mavjud emas."
                  : "Qidiruv bo'yicha ma'lumot topilmadi."}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Ro'yxatdan o'tgan o'quvchilar shu yerda ko'rinadi.
              </p>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">№</th>
                      <th className="px-5 py-4">O'quvchi</th>
                      <th className="px-5 py-4">Sinf</th>
                      <th className="px-5 py-4">Telefon</th>
                      <th className="px-5 py-4">Test</th>
                      <th className="px-5 py-4">Ro'yxatdan o'tgan</th>
                      <th className="px-5 py-4"></th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((student, index) => (
                      <tr
                        key={student.id}
                        onClick={() => openStudent(student.id)}
                        className="cursor-pointer transition hover:bg-blue-50/50"
                      >
                        <td className="px-5 py-4 text-sm text-slate-400">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">
                            {student.full_name}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                            {student.grade}-sinf
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {student.phone}
                        </td>

                        <td className="px-5 py-4 text-sm">
                          {student.test_results?.length || 0} ta
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {formatDate(student.created_at)}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-blue-600">
                          Ko'rish →
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE LIST */}

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredStudents.map((student, index) => (
                  <button
                    key={student.id}
                    onClick={() => openStudent(student.id)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <UserRound size={20} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {index + 1}. {student.full_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {student.grade}-sinf · {student.phone}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Testlar: {student.test_results?.length || 0}
                        </p>
                      </div>
                    </div>

                    <ChevronLeft
                      size={18}
                      className="shrink-0 rotate-180 text-slate-400"
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {!loading && filteredStudents.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-400">
              Jami {filteredStudents.length} ta o'quvchi ko'rsatilmoqda.
            </div>
          )}
        </section>
      </div>

      {/* ======================================
          O'QUVCHI DETAIL MODAL
      ====================================== */}

      {(detailLoading || selectedStudent || detailError) && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 p-4 sm:p-8">
          <div className="mx-auto my-5 max-w-4xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setSelectedStudent(null);
                    setDetailError("");
                  }}
                  className="rounded-xl bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronLeft size={20} />
                </button>

                <div>
                  <h3 className="font-bold">O'quvchi ma'lumotlari</h3>
                  <p className="text-xs text-slate-400">
                    Batafsil ma'lumot va test natijalari
                  </p>
                </div>
              </div>
            </div>

            {detailLoading ? (
              <div className="flex flex-col items-center py-20 text-slate-400">
                <LoaderCircle
                  size={32}
                  className="animate-spin text-blue-600"
                />
                <p className="mt-3 text-sm">Ma'lumotlar yuklanmoqda...</p>
              </div>
            ) : detailError ? (
              <div className="p-8 text-center">
                <AlertCircle size={32} className="mx-auto text-red-500" />
                <p className="mt-3 text-sm text-red-600">{detailError}</p>
              </div>
            ) : (
              selectedStudent && (
                <div className="space-y-6 p-5 sm:p-7">
                  {/* SHAXSIY MA'LUMOTLAR */}

                  <div className="rounded-2xl border border-slate-200 p-5">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                        <UserRound size={22} />
                      </div>

                      <div>
                        <h4 className="font-bold">Shaxsiy ma'lumotlar</h4>
                        <p className="text-xs text-slate-400">
                          Ro'yxatdan o'tish ma'lumotlari
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-400">F.I.Sh.</p>
                        <p className="mt-1 font-semibold">
                          {selectedStudent.full_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Sinfi</p>
                        <p className="mt-1 font-semibold">
                          {selectedStudent.grade}-sinf
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Telefon raqami</p>
                        <p className="mt-1 font-semibold">
                          {selectedStudent.phone}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Ro'yxatdan o'tgan vaqti
                        </p>
                        <p className="mt-1 font-semibold">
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
                  </div>

                  {/* O'QUVCHI MONITORINGI */}

                  <div className="rounded-2xl border border-slate-200 p-5">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                        <Eye size={22} />
                      </div>

                      <div>
                        <h4 className="font-bold">Test monitoringi</h4>
                        <p className="text-xs text-slate-400">
                          Brauzer holati o'zgarishlari qaydlari
                        </p>
                      </div>
                    </div>

                    {selectedStudent.monitoring_events?.length > 0 ? (
                      <div className="space-y-3">
                        {selectedStudent.monitoring_events.map((event) => (
                          <div
                            key={event.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {getEventName(event.event_type)}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {formatDate(event.created_at)}
                              </p>
                            </div>

                            <span
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${getEventColor(
                                event.event_type,
                              )}`}
                            >
                              {formatDuration(event.at_seconds)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-400">
                        Monitoring qaydlari mavjud emas.
                      </p>
                    )}

                    <p className="mt-3 text-xs leading-5 text-slate-400">
                      Monitoring qaydlari brauzer holati o'zgarganini bildiradi.
                      Ular qoidabuzarlik yoki AI ishlatilganining mustaqil
                      isboti hisoblanmaydi.
                    </p>
                  </div>

                  {/* TEST NATIJALARI */}

                  <div>
                    <div className="mb-4 flex items-center gap-3">
                      <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                        <Trophy size={22} />
                      </div>

                      <div>
                        <h4 className="font-bold">Test natijalari</h4>
                        <p className="text-xs text-slate-400">
                          O'quvchining topshirgan testlari
                        </p>
                      </div>
                    </div>

                    {selectedStudent.test_results?.length > 0 ? (
                      <div className="space-y-5">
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
                                {result.correct_answers}/
                                {result.total_questions}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
                              <div className="rounded-xl bg-green-50 p-3">
                                <CheckCircle2
                                  size={18}
                                  className="text-green-600"
                                />
                                <p className="mt-2 text-xl font-bold text-green-700">
                                  {result.correct_answers}
                                </p>
                                <p className="text-xs text-green-700">
                                  To'g'ri
                                </p>
                              </div>

                              <div className="rounded-xl bg-red-50 p-3">
                                <XCircle size={18} className="text-red-600" />
                                <p className="mt-2 text-xl font-bold text-red-700">
                                  {result.wrong_answers}
                                </p>
                                <p className="text-xs text-red-700">
                                  Noto'g'ri
                                </p>
                              </div>

                              <div className="rounded-xl bg-slate-100 p-3">
                                <MinusCircle
                                  size={18}
                                  className="text-slate-600"
                                />
                                <p className="mt-2 text-xl font-bold text-slate-700">
                                  {result.unanswered}
                                </p>
                                <p className="text-xs text-slate-600">
                                  Javobsiz
                                </p>
                              </div>

                              <div className="rounded-xl bg-blue-50 p-3">
                                <Clock size={18} className="text-blue-600" />
                                <p className="mt-2 text-sm font-bold text-blue-700">
                                  {formatDuration(result.duration_seconds)}
                                </p>
                                <p className="text-xs text-blue-700">
                                  Sarflangan vaqt
                                </p>
                              </div>
                            </div>

                            {/* SAVOL VA JAVOBLAR */}

                            {result.test_answers?.length > 0 && (
                              <details className="border-t border-slate-100">
                                <summary className="cursor-pointer px-4 py-4 text-sm font-semibold text-blue-700 hover:bg-slate-50">
                                  Savollar va javoblarni ko'rish (
                                  {result.test_answers.length})
                                </summary>

                                <div className="space-y-4 p-4">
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
                                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                                              {answer.question_number}-savol
                                            </p>

                                            <div className="overflow-x-auto text-sm font-semibold leading-7 text-slate-800">
                                              <MathText
                                                text={answer.question_text}
                                              />
                                            </div>
                                          </div>

                                          {answer.is_correct ? (
                                            <CheckCircle2
                                              size={19}
                                              className="shrink-0 text-green-600"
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
                                              const isCorrect =
                                                index === answer.correct_answer;

                                              const isSelected =
                                                index ===
                                                answer.selected_answer;

                                              return (
                                                <div
                                                  key={index}
                                                  className={`rounded-lg border p-3 text-xs ${
                                                    isCorrect
                                                      ? "border-green-200 bg-green-50 text-green-800"
                                                      : isSelected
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

                                                  <span className="inline-block max-w-full align-middle">
                                                    <MathText text={option} />
                                                  </span>

                                                  {isCorrect &&
                                                    " — To'g'ri javob"}

                                                  {isSelected &&
                                                    !isCorrect &&
                                                    " — O'quvchi javobi"}
                                                </div>
                                              );
                                            },
                                          )}

                                          {answer.selected_answer === null && (
                                            <p className="text-xs text-slate-400">
                                              O'quvchi bu savolga javob
                                              bermagan.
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
                      <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
                        <BookOpen
                          size={30}
                          className="mx-auto text-slate-300"
                        />
                        <p className="mt-3 font-semibold text-slate-600">
                          Hozircha test topshirilmagan.
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Test natijasi saqlangach shu yerda ko'rinadi.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </main>
  );
}