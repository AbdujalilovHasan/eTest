import katex from "katex";
import "katex/dist/katex.min.css";
import { useEffect, useMemo, useRef, useState } from "react";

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
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  Trophy,
  BookOpen,
  RefreshCw,
  Delete,
  LockKeyhole,
  LayoutDashboard,
  Activity,
  Eye,
  GraduationCap,
  Menu,
  X,
  ArrowUpRight,
  ClipboardList,
  Monitor,
  Phone,
  CircleUserRound,
  CalendarDays,
  Filter,
} from "lucide-react";

// ==========================================
// API
// ==========================================

const BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
const API_URL = BASE_URL ? `${BASE_URL}/api/admin` : "";
const PIN_LENGTH = 6;

// ==========================================
// HELPERS
// ==========================================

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

const getStudentStatus = (student, monitoringEvents = []) => {
  const hasResult = (student.test_results || []).length > 0;
  if (hasResult) {
    return {
      key: "completed",
      label: "Topshirgan",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  const backendActive =
    student.test_status === "in_progress" ||
    student.is_testing === true ||
    student.started_test === true ||
    Boolean(student.test_started_at);

  const hasMonitoring = monitoringEvents.some(
    (event) =>
      event.student_id === student.id ||
      event.student?.id === student.id ||
      (student.full_name &&
        event.student?.full_name === student.full_name &&
        String(event.student?.grade) === String(student.grade)),
  );

  if (backendActive || hasMonitoring) {
    return {
      key: "in_progress",
      label: "Testda",
      className: "border-[#2E416B]/25 bg-[#2E416B]/[0.08] text-[#2E416B]",
    };
  }

  return {
    key: "registered",
    label: "Ro'yxatdan o'tgan",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  };
};

// ==========================================
// MATH TEXT
// ==========================================

function MathText({ text }) {
  if (text === undefined || text === null || text === "") return null;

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
// REUSABLE COMPONENTS
// ==========================================

function StatCard({ title, value, subtitle, icon: Icon, variant = "default" }) {
  const iconStyles = {
    default: "bg-[#2E416B]/[0.08] text-[#2E416B]",
    success: "bg-emerald-50 text-emerald-700",
    warning: "bg-amber-50 text-amber-700",
    danger: "bg-red-50 text-red-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 border-t-4 border-t-[#2E416B] bg-white p-5 transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-tight text-[#2E416B]">
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            iconStyles[variant] || iconStyles.default
          }`}
        >
          <Icon size={19} strokeWidth={1.9} />
        </div>
      </div>

      {subtitle && <p className="mt-2.5 text-xs text-slate-400">{subtitle}</p>}
    </div>
  );
}

function SectionTitle({ title, description, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-[#2E416B]">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
        )}
      </div>

      {action}
    </div>
  );
}

function EmptyState({ icon: Icon = BookOpen, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <Icon size={22} strokeWidth={1.75} />
      </div>

      <p className="mt-3.5 text-sm font-semibold text-slate-700">{title}</p>

      {description && (
        <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
          {description}
        </p>
      )}
    </div>
  );
}

function LoadingState({ text = "Yuklanmoqda..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <LoaderCircle size={28} className="animate-spin text-[#2E416B]" />
      <p className="mt-3 text-sm font-medium">{text}</p>
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AdminPanel() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("adminToken") || "",
  );

  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const pinInputRef = useRef(null);

  const [students, setStudents] = useState([]);
  const [monitoringEvents, setMonitoringEvents] = useState([]);

  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [testFilter, setTestFilter] = useState("all");

  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [monitoringError, setMonitoringError] = useState("");

  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // ==========================================
  // LOGIN
  // ==========================================

  const handleLogin = async (e) => {
    e?.preventDefault();

    if (password.length !== PIN_LENGTH) {
      setLoginError("6 xonali PIN-kodni to'liq kiriting.");
      pinInputRef.current?.focus();
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      if (!API_URL) {
        throw new Error("VITE_API_URL sozlamasi topilmadi.");
      }

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      pinInputRef.current?.focus();
    } finally {
      setLoginLoading(false);
    }
  };

  // ==========================================
  // PIN KEYPAD (MOBILE ONLY)
  // ==========================================

  const handlePinKey = (key) => {
    setLoginError("");

    if (key === "clear") {
      setPassword("");
      return;
    }

    if (key === "backspace") {
      setPassword((current) => current.slice(0, -1));
      return;
    }

    setPassword((current) =>
      current.length < PIN_LENGTH ? `${current}${key}` : current,
    );
  };

  useEffect(() => {
    if (!token) {
      pinInputRef.current?.focus();
    }
  }, [token]);

  // ==========================================
  // ADMIN FETCH
  // ==========================================

  const adminFetch = async (url) => {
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
  };

  // ==========================================
  // DATA LOADING
  // ==========================================

  const loadStudents = async () => {
    if (!token) return;

    setLoading(true);
    setPageError("");

    try {
      const data = await adminFetch(`${API_URL}/students`);
      setStudents(data.students || []);
    } catch (error) {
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
      setMonitoringError(error.message);
    }
  };

  const refreshAll = async () => {
    await Promise.allSettled([loadStudents(), loadMonitoring()]);
  };

  useEffect(() => {
    if (token) refreshAll();
  }, [token]);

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
    setDetailLoading(false);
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
    setSidebarOpen(false);
  };

  // ==========================================
  // STATISTICS & STATUSES
  // ==========================================

  const studentStatuses = useMemo(() => {
    const map = new Map();
    for (const student of students) {
      map.set(student.id, getStudentStatus(student, monitoringEvents));
    }
    return map;
  }, [students, monitoringEvents]);

  const allResults = useMemo(
    () => students.flatMap((student) => student.test_results || []),
    [students],
  );

  const totalStudents = students.length;
  const totalTests = allResults.length;

  const completedStudents = students.filter(
    (student) => studentStatuses.get(student.id)?.key === "completed",
  ).length;

  const inProgressStudents = students.filter(
    (student) => studentStatuses.get(student.id)?.key === "in_progress",
  ).length;

  const registeredOnlyStudents = students.filter(
    (student) => studentStatuses.get(student.id)?.key === "registered",
  ).length;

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

  // ==========================================
  // GROUP STATISTICS
  // ==========================================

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
      (student) => studentStatuses.get(student.id)?.key === "completed",
    ).length;

    const inProgress = groupStudents.filter(
      (student) => studentStatuses.get(student.id)?.key === "in_progress",
    ).length;

    const registeredOnly = groupStudents.filter(
      (student) => studentStatuses.get(student.id)?.key === "registered",
    ).length;

    return {
      ...group,
      total: groupStudents.length,
      completed,
      inProgress,
      registeredOnly,
      percentage: groupStudents.length
        ? Math.round((completed / groupStudents.length) * 100)
        : 0,
    };
  });

  // ==========================================
  // SUBJECT STATISTICS
  // ==========================================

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
  // MONITORING STATISTICS
  // ==========================================

  const hiddenTabCount = monitoringEvents.filter(
    (event) => event.event_type === "tab_hidden",
  ).length;

  const blurCount = monitoringEvents.filter(
    (event) => event.event_type === "window_blur",
  ).length;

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

      const statusKey = studentStatuses.get(student.id)?.key || "registered";
      const matchesTest = testFilter === "all" || statusKey === testFilter;

      return matchesSearch && matchesGrade && matchesTest;
    });
  }, [students, search, gradeFilter, testFilter, studentStatuses]);

  // ==========================================
  // NAVIGATION
  // ==========================================

  const navigate = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const navItems = [
    { id: "dashboard", label: "Bosh sahifa", icon: LayoutDashboard },
    { id: "students", label: "O'quvchilar", icon: Users },
    { id: "monitoring", label: "Test monitoringi", icon: Activity },
    { id: "results", label: "Natijalar", icon: Trophy },
  ];

  const currentPage = navItems.find((item) => item.id === activePage);

  const eventBadge = (type) => {
    const warning = type === "tab_hidden" || type === "window_blur";
    return warning
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : "border-[#2E416B]/15 bg-[#2E416B]/[0.06] text-[#2E416B]";
  };

  // ==========================================
  // LOGIN SCREEN (SPLIT DESIGN + MOBILE KEYPAD)
  // ==========================================

  if (!token) {
    return (
      <main className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-12">
        <section className="flex flex-col justify-between bg-[#2E416B] px-6 py-7 text-white lg:col-span-5 lg:px-12 lg:py-12">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#2E416B]">
              <ShieldCheck size={24} strokeWidth={1.9} />
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide">WINTER OLYMPIAD</p>
              <p className="text-[10px] font-medium tracking-[2.2px] text-white/65">
                2026 · ADMIN PANEL
              </p>
            </div>
          </div>

          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[2.5px] text-white/60">
              Boshqaruv tizimi
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight">
              Olimpiada nazorati va natijalar markazi
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-white/75">
              Ro'yxatdan o'tgan o'quvchilar, test urinishlari, fanlar kesimidagi
              ko'rsatkichlar va brauzer monitoringini yagona panelda boshqaring.
            </p>
          </div>

          <div className="hidden items-center justify-between border-t border-white/15 pt-5 text-xs text-white/60 lg:flex">
            <span>PIN autentifikatsiya</span>
            <span>6 xonali kod</span>
          </div>
        </section>

        <section className="flex flex-1 items-center justify-center bg-[#f6f8fb] px-4 py-8 lg:col-span-7 lg:bg-white lg:px-12">
          <div className="w-full max-w-[400px] rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 lg:border-0 lg:p-0 lg:shadow-none">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                <LockKeyhole size={19} />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#2E416B]">
                  Tizimga kirish
                </h2>
                <p className="text-xs text-slate-500">
                  6 xonali administrator PIN-kodini kiriting
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-7">
              <input
                ref={pinInputRef}
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={password}
                onChange={(e) => {
                  setPassword(
                    e.target.value.replace(/\D/g, "").slice(0, PIN_LENGTH),
                  );
                  setLoginError("");
                }}
                aria-label="6 xonali PIN-kod"
                className="sr-only"
              />

              <button
                type="button"
                onClick={() => pinInputRef.current?.focus()}
                className="grid w-full grid-cols-6 gap-2 text-center"
                aria-label={`PIN maydoni, ${password.length} ta raqam kiritildi`}
              >
                {Array.from({ length: PIN_LENGTH }).map((_, index) => {
                  const filled = password.length > index;
                  const current = password.length === index;

                  return (
                    <span
                      key={index}
                      className={`flex h-13 items-center justify-center rounded-xl border text-lg font-bold transition ${
                        filled
                          ? "border-[#2E416B] bg-[#2E416B] text-white"
                          : current
                            ? "border-[#2E416B] bg-white text-[#2E416B] ring-2 ring-[#2E416B]/15"
                            : "border-slate-200 bg-slate-50 text-slate-300"
                      }`}
                    >
                      {filled ? "•" : ""}
                    </span>
                  );
                })}
              </button>

              <p className="mt-3 hidden text-center text-xs text-slate-400 md:block">
                Klaviatura orqali 6 ta raqamni tering va Enter bosing.
              </p>

              {loginError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="mt-5 grid grid-cols-3 gap-2.5 md:hidden">
                {[
                  "1",
                  "2",
                  "3",
                  "4",
                  "5",
                  "6",
                  "7",
                  "8",
                  "9",
                  "clear",
                  "0",
                  "backspace",
                ].map((key) => {
                  const isAction = key === "clear" || key === "backspace";
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={
                        loginLoading ||
                        (!isAction && password.length >= PIN_LENGTH)
                      }
                      onClick={() => handlePinKey(key)}
                      aria-label={
                        key === "clear"
                          ? "PINni tozalash"
                          : key === "backspace"
                            ? "Oxirgi raqamni o'chirish"
                            : `Raqam ${key}`
                      }
                      className={`flex h-12 items-center justify-center rounded-xl border text-base font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${
                        isAction
                          ? "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200"
                          : "border-slate-200 bg-white text-[#2E416B] hover:border-[#2E416B]/40"
                      }`}
                    >
                      {key === "clear" ? (
                        <span className="text-[10px] font-bold tracking-wider">
                          TOZALASH
                        </span>
                      ) : key === "backspace" ? (
                        <Delete size={19} />
                      ) : (
                        key
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={loginLoading || password.length !== PIN_LENGTH}
                className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2E416B] text-sm font-bold text-white transition hover:bg-[#233355] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {loginLoading ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Tekshirilmoqda...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    Davom etish
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  // ==========================================
  // MAIN LAYOUT
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-800">
      {sidebarOpen && (
        <button
          aria-label="Menyuni yopish"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#2E416B]/45 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-[#2E416B] text-white transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#2E416B]">
            <ShieldCheck size={22} strokeWidth={1.9} />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide text-white">
              WINTER OLYMPIAD
            </p>
            <p className="text-[10px] font-medium tracking-[2px] text-white/60">
              ADMIN PANEL
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-lg p-1.5 text-white/75 hover:bg-white/10 lg:hidden"
            aria-label="Menyuni yopish"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-4 pt-6">
          <p className="mb-2.5 px-3 text-[10px] font-semibold tracking-[2px] text-white/45">
            MENYU
          </p>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
                    active
                      ? "bg-white font-semibold text-[#2E416B]"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.1 : 1.8}
                    className="shrink-0"
                  />
                  <span>{item.label}</span>
                  {active && <ChevronRight size={15} className="ml-auto" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-white/[0.08] px-3.5 py-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium text-white/90">
              Tizim faol holatda
            </span>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={17} />
            Tizimdan chiqish
          </button>
        </div>
      </aside>

      {/* CONTENT WRAPPER */}
      <div className="min-h-screen lg:ml-[264px]">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-[#2E416B] transition hover:bg-slate-50 lg:hidden"
              aria-label="Menyuni ochish"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[1.5px] text-slate-400">
                Administrator
              </p>
              <h1 className="truncate text-lg font-bold text-[#2E416B]">
                {currentPage?.label}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={refreshAll}
              disabled={loading}
              className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#2E416B] transition hover:border-[#2E416B]/40 hover:bg-[#2E416B]/[0.04] disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Yangilash</span>
            </button>

            <div className="hidden h-7 w-px bg-slate-200 sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2E416B] text-white">
                <CircleUserRound size={19} />
              </div>

              <div className="hidden sm:block">
                <p className="text-xs font-bold text-[#2E416B]">
                  Administrator
                </p>
                <p className="text-[10px] text-slate-400">Boshqaruv tizimi</p>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN */}
        <main className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-7">
          {pageError && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{pageError}</span>
            </div>
          )}

          {/* DASHBOARD */}
          {activePage === "dashboard" && (
            <>
              <div className="flex flex-col justify-between gap-5 rounded-2xl bg-[#2E416B] p-6 text-white sm:flex-row sm:items-center sm:p-8">
                <div className="max-w-xl">
                  <p className="text-[11px] font-semibold tracking-[2px] text-white/65">
                    WINTER OLYMPIAD 2026
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight">
                    Boshqaruv markazi
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-white/75">
                    Olimpiada ishtirokchilari, test natijalari va monitoring
                    qaydlarini yagona tizimda kuzatib boring.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => navigate("students")}
                    className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#2E416B] transition hover:bg-slate-100"
                  >
                    <Users size={15} />
                    O'quvchilar
                    <ArrowUpRight size={14} />
                  </button>

                  <button
                    onClick={() => navigate("monitoring")}
                    className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <Activity size={15} />
                    Monitoring
                  </button>
                </div>
              </div>

              <section>
                <SectionTitle
                  title="Umumiy ko'rsatkichlar"
                  description="Olimpiada bo'yicha joriy statistika."
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    title="Jami o'quvchilar"
                    value={totalStudents}
                    subtitle="Ro'yxatdan o'tganlar"
                    icon={Users}
                  />
                  <StatCard
                    title="Test topshirganlar"
                    value={completedStudents}
                    subtitle="Natijasi mavjud"
                    icon={CheckCircle2}
                    variant="success"
                  />
                  <StatCard
                    title="Testda (jarayonda)"
                    value={inProgressStudents}
                    subtitle="Testni boshlagan, yakunlamagan"
                    icon={Activity}
                  />
                  <StatCard
                    title="Ro'yxatdan o'tgan"
                    value={registeredOnlyStudents}
                    subtitle="Testni hali boshlamagan"
                    icon={Clock}
                    variant="warning"
                  />
                </div>
              </section>

              <div className="grid gap-5 xl:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <SectionTitle
                    title="Ishtirok ko'rsatkichi"
                    description="Test topshirgan o'quvchilar ulushi."
                  />

                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-4xl font-bold tracking-tight text-[#2E416B]">
                      {participationRate}
                      <span className="ml-0.5 text-xl text-slate-400">%</span>
                    </p>
                    <p className="text-xs font-semibold text-slate-500">
                      {completedStudents} / {totalStudents} nafar
                    </p>
                  </div>

                  <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#2E416B] transition-all duration-500"
                      style={{ width: `${participationRate}%` }}
                    />
                  </div>

                  <div className="mt-3.5 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                    <span>Topshirgan: {completedStudents}</span>
                    <span>Testda: {inProgressStudents}</span>
                    <span>Boshlamagan: {registeredOnlyStudents}</span>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <SectionTitle
                    title="Umumiy test natijasi"
                    description="Barcha javoblar kesimida o'rtacha ko'rsatkich."
                  />

                  <div className="flex items-center justify-between gap-3">
                    <p className="text-4xl font-bold tracking-tight text-[#2E416B]">
                      {averageScore}%
                    </p>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                      <Trophy size={24} />
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
                      <p className="text-lg font-bold text-emerald-700">
                        {totalCorrect}
                      </p>
                      <p className="text-[11px] font-medium text-emerald-700">
                        To'g'ri
                      </p>
                    </div>

                    <div className="rounded-xl border border-red-100 bg-red-50/70 p-3">
                      <p className="text-lg font-bold text-red-700">
                        {totalWrong}
                      </p>
                      <p className="text-[11px] font-medium text-red-700">
                        Noto'g'ri
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-lg font-bold text-slate-700">
                        {totalUnanswered}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        Javobsiz
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <SectionTitle
                  title="Sinflar kesimida ishtirok"
                  description="Olimpiada guruhlari bo'yicha faollik."
                />

                <div className="grid gap-4 lg:grid-cols-3">
                  {groupStatistics.map((group) => (
                    <div
                      key={group.name}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2E416B]/[0.08] text-[#2E416B]">
                            <GraduationCap size={18} />
                          </div>
                          <p className="text-sm font-bold text-[#2E416B]">
                            {group.name}
                          </p>
                        </div>

                        <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2E416B] ring-1 ring-slate-200">
                          {group.total} nafar
                        </span>
                      </div>

                      <p className="mt-4 text-2xl font-bold text-[#2E416B]">
                        {group.percentage}%
                      </p>

                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[#2E416B] transition-all"
                          style={{ width: `${group.percentage}%` }}
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap justify-between gap-1 text-xs text-slate-500">
                        <span>{group.completed} topshirgan</span>
                        <span>{group.inProgress} testda</span>
                        <span>{group.registeredOnly} boshlamagan</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 p-6">
                  <SectionTitle
                    title="Fanlar bo'yicha natijalar"
                    description="Fanlar kesimida testlar va to'g'ri javoblar ulushi."
                  />
                </div>

                {subjectStatistics.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-6 py-3.5">Fan</th>
                          <th className="px-6 py-3.5">Testlar</th>
                          <th className="px-6 py-3.5">To'g'ri javob</th>
                          <th className="px-6 py-3.5">Natija</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {subjectStatistics.map((subject) => (
                          <tr
                            key={subject.name}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-6 py-4 text-sm font-semibold text-[#2E416B]">
                              {subject.name}
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600">
                              {subject.tests}
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600">
                              {subject.correct} / {subject.questions}
                            </td>
                            <td className="px-6 py-4">
                              <span className="rounded-lg bg-[#2E416B]/[0.08] px-2.5 py-1 text-xs font-bold text-[#2E416B]">
                                {subject.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    icon={BookOpen}
                    title="Fanlar bo'yicha natijalar yo'q"
                    description="Test natijalari saqlangandan so'ng statistika shu yerda ko'rinadi."
                  />
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <SectionTitle
                  title="So'nggi monitoring hodisalari"
                  description="Brauzer sahifasi va oynasi holatidagi o'zgarishlar."
                  action={
                    <button
                      onClick={() => navigate("monitoring")}
                      className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#2E416B] transition hover:bg-[#2E416B]/[0.06]"
                    >
                      Barchasini ko'rish
                      <ChevronRight size={15} />
                    </button>
                  }
                />

                {monitoringError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {monitoringError}
                  </div>
                ) : monitoringEvents.length ? (
                  <div className="space-y-2">
                    {monitoringEvents.slice(0, 5).map((event) => (
                      <div
                        key={event.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#2E416B] ring-1 ring-slate-200">
                            <Activity size={16} />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#2E416B]">
                              {event.student?.full_name || "Noma'lum o'quvchi"}
                            </p>
                            <p className="text-xs text-slate-400">
                              {getEventName(event.event_type)} ·{" "}
                              {formatDate(event.created_at)}
                            </p>
                          </div>
                        </div>

                        <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
                          {formatDuration(event.at_seconds)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Activity}
                    title="Monitoring qaydlari mavjud emas"
                  />
                )}
              </section>
            </>
          )}

          {/* STUDENTS */}
          {activePage === "students" && (
            <section>
              <SectionTitle
                title="O'quvchilar ro'yxati"
                description={`${filteredStudents.length} nafar o'quvchi ko'rsatilmoqda.`}
              />

              <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Jami"
                  value={totalStudents}
                  subtitle="Ro'yxatdagi o'quvchilar"
                  icon={Users}
                />
                <StatCard
                  title="Topshirgan"
                  value={completedStudents}
                  subtitle="Natijasi bor"
                  icon={CheckCircle2}
                  variant="success"
                />
                <StatCard
                  title="Testda"
                  value={inProgressStudents}
                  subtitle="Jarayonda"
                  icon={Activity}
                />
                <StatCard
                  title="Ro'yxatdan o'tgan"
                  value={registeredOnlyStudents}
                  subtitle="Testni boshlamagan"
                  icon={Clock}
                  variant="warning"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={17}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Ism, telefon yoki sinf bo'yicha qidirish..."
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#2E416B] focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <div className="relative flex-1 sm:flex-none">
                      <Filter
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <select
                        value={gradeFilter}
                        onChange={(e) => setGradeFilter(e.target.value)}
                        className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-sm font-medium text-slate-700 outline-none transition focus:border-[#2E416B] sm:w-auto"
                      >
                        <option value="all">Barcha sinflar</option>
                        {Array.from({ length: 11 }, (_, i) => i + 1).map(
                          (grade) => (
                            <option key={grade} value={String(grade)}>
                              {grade}-sinf
                            </option>
                          ),
                        )}
                      </select>
                    </div>

                    <select
                      value={testFilter}
                      onChange={(e) => setTestFilter(e.target.value)}
                      className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#2E416B] sm:flex-none"
                    >
                      <option value="all">Barcha holatlar</option>
                      <option value="completed">Topshirgan</option>
                      <option value="in_progress">Testda (jarayonda)</option>
                      <option value="registered">Faqat ro'yxatdan o'tgan</option>
                    </select>
                  </div>
                </div>

                {loading ? (
                  <LoadingState text="O'quvchilar yuklanmoqda..." />
                ) : filteredStudents.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="O'quvchilar topilmadi"
                    description="Qidiruv yoki filtr shartlarini o'zgartirib ko'ring."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3.5">№</th>
                          <th className="px-5 py-3.5">O'quvchi</th>
                          <th className="px-5 py-3.5">Sinf</th>
                          <th className="px-5 py-3.5">Telefon</th>
                          <th className="px-5 py-3.5">Testlar</th>
                          <th className="px-5 py-3.5">Holat</th>
                          <th className="px-5 py-3.5">Sana</th>
                          <th className="px-5 py-3.5" />
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((student, index) => {
                          const status = studentStatuses.get(student.id);

                          return (
                            <tr
                              key={student.id}
                              onClick={() => openStudent(student.id)}
                              className="cursor-pointer transition hover:bg-[#2E416B]/[0.03]"
                            >
                              <td className="px-5 py-3.5 text-xs font-medium text-slate-400">
                                {index + 1}
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2E416B]/[0.08] text-[#2E416B]">
                                    <UserRound size={17} />
                                  </div>
                                  <span className="whitespace-nowrap text-sm font-semibold text-[#2E416B]">
                                    {student.full_name}
                                  </span>
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-sm text-slate-600">
                                {student.grade}-sinf
                              </td>
                              <td className="px-5 py-3.5 text-sm text-slate-500">
                                {student.phone || "—"}
                              </td>
                              <td className="px-5 py-3.5 text-sm font-semibold text-slate-700">
                                {student.test_results?.length || 0}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${status.className}`}
                                >
                                  {status.label}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                                {formatDate(student.created_at)}
                              </td>
                              <td className="px-5 py-3.5 text-[#2E416B]/60">
                                <ChevronRight size={17} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* MONITORING */}
          {activePage === "monitoring" && (
            <section>
              <SectionTitle
                title="Test monitoringi"
                description="Olimpiada davomida qayd etilgan brauzer hodisalari."
              />

              {monitoringError && (
                <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={18} />
                  {monitoringError}
                </div>
              )}

              <div className="mb-5 grid gap-4 sm:grid-cols-3">
                <StatCard
                  title="Jami hodisalar"
                  value={monitoringEvents.length}
                  subtitle="Saqlangan qaydlar"
                  icon={Activity}
                />
                <StatCard
                  title="Sahifadan chiqish"
                  value={hiddenTabCount}
                  subtitle="Tab hidden qaydlari"
                  icon={Eye}
                  variant="warning"
                />
                <StatCard
                  title="Oyna fokusdan chiqishi"
                  value={blurCount}
                  subtitle="Window blur qaydlari"
                  icon={Monitor}
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <h3 className="font-bold text-[#2E416B]">
                      Hodisalar tarixi
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Oxirgi 500 tagacha monitoring hodisasi.
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#2E416B]/[0.08] px-3 py-1.5 text-xs font-bold text-[#2E416B]">
                    {monitoringEvents.length} ta qayd
                  </span>
                </div>

                {monitoringEvents.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3.5">O'quvchi</th>
                          <th className="px-5 py-3.5">Sinf</th>
                          <th className="px-5 py-3.5">Hodisa</th>
                          <th className="px-5 py-3.5">Test vaqti</th>
                          <th className="px-5 py-3.5">Sana</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {monitoringEvents.map((event) => (
                          <tr
                            key={event.id}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-3.5 text-sm font-semibold text-[#2E416B]">
                              {event.student?.full_name || "Noma'lum"}
                            </td>
                            <td className="px-5 py-3.5 text-sm text-slate-500">
                              {event.student?.grade
                                ? `${event.student.grade}-sinf`
                                : "—"}
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${eventBadge(event.event_type)}`}
                              >
                                {getEventName(event.event_type)}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-500">
                              {formatDuration(event.at_seconds)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                              {formatDate(event.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    icon={Activity}
                    title="Monitoring qaydlari mavjud emas"
                  />
                )}
              </div>

              <p className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-500">
                Eslatma: ushbu qaydlar faqat brauzer sahifasi yoki oynasi holati
                o'zgarganini bildiradi. Ular qoidabuzarlikning mustaqil isboti
                emas.
              </p>
            </section>
          )}

          {/* RESULTS */}
          {activePage === "results" && (
            <section>
              <SectionTitle
                title="Olimpiada natijalari"
                description="Saqlangan test natijalari va fanlar kesimidagi ko'rsatkichlar."
              />

              <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Jami urinishlar"
                  value={totalTests}
                  subtitle="Test natijalari"
                  icon={ClipboardList}
                />
                <StatCard
                  title="To'g'ri javoblar"
                  value={totalCorrect}
                  subtitle="Barcha testlar bo'yicha"
                  icon={CheckCircle2}
                  variant="success"
                />
                <StatCard
                  title="Noto'g'ri javoblar"
                  value={totalWrong}
                  subtitle="Barcha testlar bo'yicha"
                  icon={XCircle}
                  variant="danger"
                />
                <StatCard
                  title="O'rtacha natija"
                  value={`${averageScore}%`}
                  subtitle="To'g'ri javoblar ulushi"
                  icon={Trophy}
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 p-5">
                  <h3 className="font-bold text-[#2E416B]">
                    Fanlar kesimida natijalar
                  </h3>
                </div>

                {subjectStatistics.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3.5">Fan</th>
                          <th className="px-5 py-3.5">Testlar soni</th>
                          <th className="px-5 py-3.5">To'g'ri javoblar</th>
                          <th className="px-5 py-3.5">Savollar</th>
                          <th className="px-5 py-3.5">Foiz</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {subjectStatistics.map((subject) => (
                          <tr
                            key={subject.name}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-3.5 text-sm font-semibold text-[#2E416B]">
                              {subject.name}
                            </td>
                            <td className="px-5 py-3.5 text-sm text-slate-600">
                              {subject.tests}
                            </td>
                            <td className="px-5 py-3.5 text-sm text-slate-600">
                              {subject.correct}
                            </td>
                            <td className="px-5 py-3.5 text-sm text-slate-600">
                              {subject.questions}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="rounded-lg bg-[#2E416B]/[0.08] px-2.5 py-1 text-xs font-bold text-[#2E416B]">
                                {subject.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    icon={Trophy}
                    title="Hozircha natijalar mavjud emas"
                  />
                )}
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 p-5">
                  <h3 className="font-bold text-[#2E416B]">
                    O'quvchilar natijalari
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Batafsil natijalarni ko'rish uchun o'quvchini tanlang.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {students.filter((s) => (s.test_results || []).length > 0)
                    .length ? (
                    students
                      .filter((s) => (s.test_results || []).length > 0)
                      .map((student) => (
                        <button
                          key={student.id}
                          onClick={() => openStudent(student.id)}
                          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#2E416B]/[0.03]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2E416B]/[0.08] text-[#2E416B]">
                              <UserRound size={17} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#2E416B]">
                                {student.full_name}
                              </p>
                              <p className="text-xs text-slate-400">
                                {student.grade}-sinf ·{" "}
                                {student.test_results.length} ta test
                              </p>
                            </div>
                          </div>

                          <ChevronRight
                            size={17}
                            className="shrink-0 text-slate-400"
                          />
                        </button>
                      ))
                  ) : (
                    <EmptyState
                      icon={ClipboardList}
                      title="Test topshirgan o'quvchilar yo'q"
                    />
                  )}
                </div>
              </div>
            </section>
          )}

          {/* FOOTER */}
          <footer className="border-t border-slate-200 pt-5 text-center">
            <p className="text-[11px] font-semibold tracking-[1.5px] text-slate-400">
              WINTER OLYMPIAD 2026
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Administrator boshqaruv tizimi
            </p>
          </footer>
        </main>
      </div>

      {/* STUDENT DETAIL MODAL */}
      {(detailLoading || selectedStudent || detailError) && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-[#2E416B]/50 p-3 backdrop-blur-[2px] sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeStudent();
          }}
        >
          <div className="mx-auto my-4 max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                  <UserRound size={19} />
                </div>
                <div>
                  <h3 className="font-bold text-[#2E416B]">O'quvchi profili</h3>
                  <p className="text-xs text-slate-400">Batafsil ma'lumotlar</p>
                </div>
              </div>

              <button
                onClick={closeStudent}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#2E416B]"
                aria-label="Yopish"
              >
                <X size={18} />
              </button>
            </div>

            {detailLoading ? (
              <LoadingState text="Ma'lumotlar yuklanmoqda..." />
            ) : detailError ? (
              <div className="p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <AlertCircle size={24} />
                </div>
                <p className="mt-3 text-sm font-semibold text-red-700">
                  {detailError}
                </p>
                <button
                  onClick={closeStudent}
                  className="mt-5 rounded-xl bg-[#2E416B] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#243457]"
                >
                  Yopish
                </button>
              </div>
            ) : (
              selectedStudent && (
                <div className="space-y-6 p-5 sm:p-6">
                  <section className="overflow-hidden rounded-2xl border border-slate-200">
                    <div className="bg-[#2E416B] p-5 text-white">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                          <GraduationCap size={24} />
                        </div>
                        <div>
                          <h4 className="text-lg font-bold">
                            {selectedStudent.full_name}
                          </h4>
                          <p className="text-sm text-white/75">
                            {selectedStudent.grade}-sinf o'quvchisi
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-5 p-5 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Telefon raqami
                        </p>
                        <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#2E416B]">
                          <Phone size={15} className="text-[#2E416B]/70" />
                          {selectedStudent.phone || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Ro'yxatdan o'tgan
                        </p>
                        <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#2E416B]">
                          <CalendarDays
                            size={15}
                            className="text-[#2E416B]/70"
                          />
                          {formatDate(selectedStudent.created_at)}
                        </p>
                      </div>

                      <div className="sm:col-span-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          O'quvchi ID
                        </p>
                        <p className="mt-1.5 break-all rounded-xl bg-slate-50 p-3 font-mono text-xs text-slate-600">
                          {selectedStudent.id}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 p-5">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <Activity size={19} />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#2E416B]">
                          Test monitoringi
                        </h4>
                        <p className="text-xs text-slate-400">
                          {selectedStudent.monitoring_events?.length || 0} ta
                          qayd
                        </p>
                      </div>
                    </div>

                    {selectedStudent.monitoring_events?.length ? (
                      <div className="space-y-2">
                        {selectedStudent.monitoring_events.map((event) => (
                          <div
                            key={event.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                          >
                            <div>
                              <p className="text-sm font-semibold text-[#2E416B]">
                                {getEventName(event.event_type)}
                              </p>
                              <p className="text-xs text-slate-400">
                                {formatDate(event.created_at)}
                              </p>
                            </div>
                            <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
                              {formatDuration(event.at_seconds)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        icon={Activity}
                        title="Monitoring qaydlari mavjud emas"
                      />
                    )}
                  </section>

                  <section>
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                        <Trophy size={19} />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#2E416B]">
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
                            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3.5">
                              <div>
                                <p className="font-bold text-[#2E416B]">
                                  {result.subjects?.name || "Fan"}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {formatDate(result.created_at)}
                                </p>
                              </div>

                              <span className="rounded-lg bg-[#2E416B] px-3 py-1.5 text-xs font-bold text-white">
                                {result.correct_answers}/
                                {result.total_questions}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-4">
                              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                                <CheckCircle2
                                  size={17}
                                  className="text-emerald-700"
                                />
                                <p className="mt-1.5 text-lg font-bold text-emerald-700">
                                  {result.correct_answers}
                                </p>
                                <p className="text-[11px] font-medium text-emerald-700">
                                  To'g'ri
                                </p>
                              </div>

                              <div className="rounded-xl border border-red-100 bg-red-50 p-3">
                                <XCircle size={17} className="text-red-700" />
                                <p className="mt-1.5 text-lg font-bold text-red-700">
                                  {result.wrong_answers}
                                </p>
                                <p className="text-[11px] font-medium text-red-700">
                                  Noto'g'ri
                                </p>
                              </div>

                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                <MinusCircle
                                  size={17}
                                  className="text-slate-600"
                                />
                                <p className="mt-1.5 text-lg font-bold text-slate-700">
                                  {result.unanswered}
                                </p>
                                <p className="text-[11px] font-medium text-slate-600">
                                  Javobsiz
                                </p>
                              </div>

                              <div className="rounded-xl border border-[#2E416B]/15 bg-[#2E416B]/[0.05] p-3">
                                <Clock size={17} className="text-[#2E416B]" />
                                <p className="mt-1.5 text-sm font-bold text-[#2E416B]">
                                  {formatDuration(result.duration_seconds)}
                                </p>
                                <p className="text-[11px] font-medium text-[#2E416B]/75">
                                  Sarflangan vaqt
                                </p>
                              </div>
                            </div>

                            {result.test_answers?.length > 0 && (
                              <details className="border-t border-slate-100">
                                <summary className="cursor-pointer px-4 py-3.5 text-sm font-semibold text-[#2E416B] transition hover:bg-slate-50">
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
                                            <p className="mb-1.5 text-[10px] font-bold tracking-wider text-slate-400">
                                              {answer.question_number}-SAVOL
                                            </p>
                                            <div className="overflow-x-auto text-sm font-semibold leading-7 text-slate-800">
                                              <MathText
                                                text={answer.question_text}
                                              />
                                            </div>
                                          </div>

                                          {answer.is_correct ? (
                                            <CheckCircle2
                                              size={18}
                                              className="shrink-0 text-emerald-600"
                                            />
                                          ) : (
                                            <XCircle
                                              size={18}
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
                                                index ===
                                                answer.selected_answer;

                                              return (
                                                <div
                                                  key={index}
                                                  className={`rounded-xl border px-3 py-2.5 text-xs leading-6 ${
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
                                                  {correct &&
                                                    " — To'g'ri javob"}
                                                  {selected &&
                                                    !correct &&
                                                    " — O'quvchi javobi"}
                                                </div>
                                              );
                                            },
                                          )}

                                          {answer.selected_answer === null && (
                                            <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-400">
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
                        <BookOpen
                          size={28}
                          className="mx-auto text-slate-300"
                        />
                        <p className="mt-2.5 text-sm font-semibold text-slate-600">
                          Test natijalari mavjud emas.
                        </p>
                      </div>
                    )}
                  </section>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}