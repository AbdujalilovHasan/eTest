import { useEffect, useState } from "react";
import {
  UserRound,
  GraduationCap,
  Phone,
  Trophy,
  ClipboardCheck,
  Clock3,
  LogOut,
  RefreshCw,
  ShieldCheck,
  BookOpen,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

export default function Dashboard({ student, onLogout, onStartTest }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/results/my-result`, {
        headers: {
          Authorization: `Bearer ${student.token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Ma'lumotlarni yuklab bo'lmadi.");
      }

      setData(result);
    } catch (err) {
      setError(err.message || "Server bilan bog'lanishda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const fullName = student.full_name || "O'quvchi";
  const grade = student.grade;

  const status = data?.status || "not_started";

  const statusInfo = {
    not_started: {
      title: "Test boshlanmagan",
      description: "Siz hali olimpiada testini boshlamagansiz.",
      badge: "border-slate-200 bg-slate-50 text-[#2E416B]",
      box: "border-slate-200 bg-slate-50/70",
      titleColor: "text-[#2E416B]",
    },
    in_progress: {
      title: "Test jarayonda",
      description: "Sizning testingiz hali yakunlanmagan.",
      badge: "border-[#2E416B]/25 bg-[#2E416B]/[0.08] text-[#2E416B]",
      box: "border-[#2E416B]/20 bg-[#2E416B]/[0.04]",
      titleColor: "text-[#2E416B]",
    },
    submitted: {
      title: "Test topshirilgan",
      description: "Javoblaringiz muvaffaqiyatli saqlangan.",
      badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
      box: "border-emerald-200 bg-emerald-50/70",
      titleColor: "text-emerald-800",
    },
    expired: {
      title: "Test vaqti tugagan",
      description: "Test uchun ajratilgan vaqt yakunlangan.",
      badge: "border-amber-200 bg-amber-50 text-amber-700",
      box: "border-amber-200 bg-amber-50/70",
      titleColor: "text-amber-800",
    },
  };

  const currentStatus = statusInfo[status] || statusInfo.not_started;

  const formatDuration = (seconds) => {
    if (typeof seconds !== "number") return "—";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes} daq. ${remainingSeconds} son.`;
  };

  const totalQuestions = Number(data?.result?.total_questions) || 0;
  const correctAnswers = Number(data?.result?.correct_answers) || 0;
  const scorePercent = totalQuestions
    ? Math.round((correctAnswers / totalQuestions) * 100)
    : 0;

  return (
    <main className="min-h-screen bg-[#f4f6fa] text-slate-800">
      {/* HEADER */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B] text-white">
              <ShieldCheck size={20} strokeWidth={1.9} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
                QISHKI OLIMPIADA
              </p>
              <h1 className="text-lg font-bold tracking-tight text-[#2E416B]">
                Shaxsiy kabinet
              </h1>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#2E416B] transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Chiqish</span>
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-7 sm:py-9">
        {/* HERO BANNER */}
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-[#2E416B] p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/90">
              <CheckCircle2 size={14} />
              Ishtirokchi profili
            </div>

            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Xush kelibsiz, {fullName}
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/75">
              QISHKI OLIMPIADA doirasidagi shaxsiy ma'lumotlaringiz, test
              jarayoni va yakuniy natijalaringiz shu sahifada aks etadi.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#2E416B]">
              <GraduationCap size={24} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-white/60">
                SINF
              </p>
              <p className="text-xl font-bold text-white">{grade}-sinf</p>
            </div>
          </div>
        </div>

        {/* PROFILE CARDS */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 border-t-4 border-t-[#2E416B] bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                <UserRound size={19} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                F.I.Sh.
              </p>
            </div>
            <p className="mt-4 break-words text-base font-bold text-[#2E416B]">
              {fullName}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 border-t-4 border-t-[#2E416B] bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                <GraduationCap size={19} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Sinf
              </p>
            </div>
            <p className="mt-4 text-base font-bold text-[#2E416B]">
              {grade}-sinf
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 border-t-4 border-t-[#2E416B] bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                <Phone size={19} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Telefon
              </p>
            </div>
            <p className="mt-4 text-base font-bold text-[#2E416B]">
              {student.phone || "—"}
            </p>
          </div>
        </div>

        {/* STATUS & RESULT */}
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                  <ClipboardCheck size={21} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#2E416B]">
                    Olimpiada holati
                  </h3>
                  <p className="text-xs text-slate-500">
                    Test ishtirokingizning joriy bosqichi
                  </p>
                </div>
              </div>

              <button
                onClick={loadDashboard}
                disabled={loading}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-[#2E416B] transition hover:bg-slate-50 disabled:opacity-50"
                title="Yangilash"
                aria-label="Yangilash"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>

            {loading ? (
              <div className="flex min-h-44 items-center justify-center">
                <RefreshCw className="animate-spin text-[#2E416B]" size={26} />
              </div>
            ) : error ? (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <AlertCircle size={18} />
                  Ma'lumot yuklanmadi
                </div>
                <p className="mt-1.5 text-sm">{error}</p>
                <button
                  onClick={loadDashboard}
                  className="mt-4 rounded-xl bg-[#2E416B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#233355]"
                >
                  Qayta urinish
                </button>
              </div>
            ) : (
              <>
                <div
                  className={`mt-6 rounded-xl border p-5 ${currentStatus.box}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className={`text-base font-bold ${currentStatus.titleColor}`}>
                      {currentStatus.title}
                    </p>
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${currentStatus.badge}`}
                    >
                      Holat
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {currentStatus.description}
                  </p>
                </div>

                {status === "not_started" && (
                  <button
                    onClick={onStartTest}
                    className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2E416B] px-5 text-sm font-bold text-white transition hover:bg-[#233355]"
                  >
                    Olimpiadani boshlash
                    <ArrowRight size={17} />
                  </button>
                )}

                {status === "in_progress" && (
                  <button
                    onClick={onStartTest}
                    className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2E416B] px-5 text-sm font-bold text-white transition hover:bg-[#233355]"
                  >
                    Testni davom ettirish
                    <ArrowRight size={17} />
                  </button>
                )}

                {status === "expired" && (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Test vaqti tugagan. Holat bo'yicha olimpiada
                    tashkilotchilariga murojaat qiling.
                  </div>
                )}

                {status === "submitted" && (
                  <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                    Javoblaringiz qabul qilingan. Yakuniy natijalar olimpiada
                    tugagach e'lon qilinadi.
                  </div>
                )}
              </>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2E416B]/[0.08] text-[#2E416B]">
                <Trophy size={21} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#2E416B]">
                  Test natijasi
                </h3>
                <p className="text-xs text-slate-500">
                  Sizning ko'rsatkichlaringiz
                </p>
              </div>
            </div>

            {loading ? (
              <div className="mt-10 flex justify-center">
                <RefreshCw className="animate-spin text-[#2E416B]" />
              </div>
            ) : data?.result ? (
              <div className="mt-6 space-y-5">
                <div className="rounded-xl border border-[#2E416B]/15 bg-[#2E416B]/[0.04] p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2E416B]/75">
                      To'g'ri javoblar
                    </p>
                    <span className="rounded-lg bg-[#2E416B] px-2.5 py-1 text-xs font-bold text-white">
                      {scorePercent}%
                    </span>
                  </div>
                  <p className="mt-2 text-4xl font-extrabold text-[#2E416B]">
                    {data.result.correct_answers}
                    <span className="text-lg font-semibold text-slate-400">
                      /{data.result.total_questions}
                    </span>
                  </p>
                  <div className="mt-3.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#2E416B] transition-all duration-500"
                      style={{ width: `${scorePercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <p className="text-xs font-medium text-emerald-700">
                      To'g'ri
                    </p>
                    <p className="mt-1 text-2xl font-bold text-emerald-800">
                      {data.result.correct_answers}
                    </p>
                  </div>

                  <div className="rounded-xl border border-red-100 bg-red-50 p-4">
                    <p className="text-xs font-medium text-red-700">
                      Noto'g'ri
                    </p>
                    <p className="mt-1 text-2xl font-bold text-red-800">
                      {data.result.wrong_answers}
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                    <p className="text-xs font-medium text-amber-700">
                      Javobsiz
                    </p>
                    <p className="mt-1 text-2xl font-bold text-amber-800">
                      {data.result.unanswered}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-600">
                      Savollar
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#2E416B]">
                      {data.result.total_questions}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
                  <Clock3 size={16} className="text-[#2E416B]" />
                  Sarflangan vaqt:{" "}
                  {formatDuration(data.result.duration_seconds)}
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-7 text-center">
                <BookOpen size={32} className="mx-auto text-slate-400" />
                <p className="mt-3 text-sm font-bold text-[#2E416B]">
                  Hozircha natija mavjud emas
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Test yakunlangach natijangiz shu yerda ko'rinadi.
                </p>
              </div>
            )}
          </section>
        </div>

        <footer className="border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
          QISHKI OLIMPIADA · Shaxsiy kabinet
        </footer>
      </section>
    </main>
  );
}