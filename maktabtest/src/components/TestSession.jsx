import { useState, useEffect, useCallback, useRef } from "react";

import {
  ChevronLeft,
  ChevronRight,
  Send,
  AlertCircle,
  CheckCircle,
  LoaderCircle,
  AlertTriangle,
  Clock3,
} from "lucide-react";

import TestIntro from "./TestIntro";
import TestHeader from "./TestHeader";
import Timer from "./Timer";
import QuestionCard from "./QuestionCard";

const TEST_DURATION = 1800;
const MAX_MONITORING_EVENTS = 100;

export default function TestSession({ student }) {
  const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

  const storageKey = student?.id ? `winter_olympiad_test_${student.id}` : null;

  const resultKey = student?.id ? `winter_olympiad_result_${student.id}` : null;

  const monitoringKey = student?.id
    ? `winter_olympiad_monitoring_${student.id}`
    : null;

  const [restoring, setRestoring] = useState(true);
  const [started, setStarted] = useState(false);
  const [startedAt, setStartedAt] = useState(null);

  // SAVOLLAR ENDI BACKENDDAN KELADI
  const [serverQuestions, setServerQuestions] = useState([]);

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [seconds, setSeconds] = useState(TEST_DURATION);

  const [finished, setFinished] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [expired, setExpired] = useState(false);

  const [showConfirm, setShowConfirm] = useState(false);
  const [sendError, setSendError] = useState("");

  const finishLock = useRef(false);
  const answersRef = useRef({});
  const startedAtRef = useRef(null);
  const monitoringEventsRef = useRef([]);
  const currentRef = useRef(0);

  // ==========================================
  // LOCAL STORAGE
  // ==========================================

  const saveLocal = (key, value) => {
    if (!key) return;

    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("LOCAL STORAGE ERROR:", error);
    }
  };

  const getJSON = (key) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch {
      return null;
    }
  };

  // ==========================================
  // AUTHORIZATION HEADER
  // ==========================================

  const getAuthHeaders = useCallback(() => {
    if (!student?.token) {
      throw new Error(
        "Tizimga kirish ma'lumotlari topilmadi. Qayta tizimga kiring!",
      );
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${student.token}`,
    };
  }, [student?.token]);

  // ==========================================
  // SERVERDAN TEST SESSIYASI VA SAVOLLARNI OLISH
  // ==========================================

  const requestSession = useCallback(async () => {
    if (!student?.id || !API_URL) {
      throw new Error("O'quvchi yoki backend manzili topilmadi!");
    }

    const response = await fetch(`${API_URL}/api/results/start`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({}),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.success) {
      const error = new Error(
        data?.message || "Test sessiyasini olishda xatolik!",
      );

      error.status = response.status;
      error.sessionStatus = data?.status;

      throw error;
    }

    // Backend savollarni ikki xil joylashuvdan qaytarishi mumkin.
    // Ikkala formatni ham qabul qilamiz.
    const session = data.session;

    const questions = data.questions || session?.questions;

    if (!session) {
      throw new Error("Server test sessiyasini qaytarmadi!");
    }

    if (!Array.isArray(questions) || questions.length !== 20) {
      throw new Error(
        "Backenddan 20 ta test savoli kelmadi. Savollar bazasini tekshiring!",
      );
    }

    const validQuestions = questions.every(
      (question) =>
        question &&
        typeof question.question === "string" &&
        Array.isArray(question.options) &&
        question.options.length === 4,
    );

    if (!validQuestions) {
      throw new Error("Backend qaytargan savollar formati noto'g'ri!");
    }

    return {
      ...session,
      questions,
    };
  }, [student?.id, API_URL, getAuthHeaders]);

  // ==========================================
  // TEST HOLATINI TIKLASH
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      if (!storageKey || !resultKey) {
        setRestoring(false);
        return;
      }

      const savedResult = getJSON(resultKey);

      if (savedResult?.sent === true) {
        setSent(true);
        setFinished(true);
        setStarted(true);
        setRestoring(false);
        return;
      }

      const saved = getJSON(storageKey);

      if (!saved?.started) {
        setRestoring(false);
        return;
      }

      try {
        const session = await requestSession();

        if (cancelled) return;

        const questions = session.questions;

        const serverStartedAt = new Date(session.started_at).getTime();

        const serverExpiresAt = new Date(session.expires_at).getTime();

        if (
          !Number.isFinite(serverStartedAt) ||
          !Number.isFinite(serverExpiresAt)
        ) {
          throw new Error("Server test vaqtlarini noto'g'ri qaytardi!");
        }

        const savedAnswers =
          saved.answers &&
          typeof saved.answers === "object" &&
          !Array.isArray(saved.answers)
            ? saved.answers
            : {};

        const savedCurrent = Math.min(
          Math.max(0, Number(saved.current) || 0),
          questions.length - 1,
        );

        const remaining = Math.max(
          0,
          Math.ceil((serverExpiresAt - Date.now()) / 1000),
        );

        const savedEvents = getJSON(monitoringKey);

        monitoringEventsRef.current = Array.isArray(savedEvents)
          ? savedEvents.slice(0, MAX_MONITORING_EVENTS)
          : [];

        startedAtRef.current = serverStartedAt;
        answersRef.current = savedAnswers;
        currentRef.current = savedCurrent;

        setServerQuestions(questions);
        setStartedAt(serverStartedAt);
        setAnswers(savedAnswers);
        setCurrent(savedCurrent);
        setSeconds(remaining);
        setStarted(true);

        if (remaining <= 0) {
          setExpired(true);
          setFinished(true);
        } else if (saved.finished === true) {
          setFinished(true);
        }
      } catch (error) {
        console.error("RESTORE TEST ERROR:", error);

        if (cancelled) return;

        if (error.sessionStatus === "expired") {
          setExpired(true);
          setFinished(true);
        } else if (error.sessionStatus === "submitted") {
          setSent(true);
          setFinished(true);
        } else {
          setSendError(error.message);
        }
      } finally {
        if (!cancelled) {
          setRestoring(false);
        }
      }
    };

    restore();

    return () => {
      cancelled = true;
    };
  }, [storageKey, resultKey, monitoringKey, requestSession]);

  // ==========================================
  // TEST HOLATINI LOCAL SAQLASH
  // ==========================================

  useEffect(() => {
    if (restoring || !started || !startedAt || !storageKey || sent) {
      return;
    }

    saveLocal(storageKey, {
      started: true,
      startedAt,
      current,
      answers,
      finished,
    });
  }, [
    restoring,
    started,
    startedAt,
    current,
    answers,
    finished,
    storageKey,
    sent,
  ]);

  // ==========================================
  // MONITORING
  // ==========================================

  useEffect(() => {
    if (
      !started ||
      finished ||
      restoring ||
      !monitoringKey ||
      !startedAtRef.current
    ) {
      return;
    }

    const recordEvent = (type) => {
      if (monitoringEventsRef.current.length >= MAX_MONITORING_EVENTS) {
        return;
      }

      const event = {
        type,
        at_seconds: Math.min(
          TEST_DURATION,
          Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)),
        ),
        recorded_at: new Date().toISOString(),
      };

      monitoringEventsRef.current = [...monitoringEventsRef.current, event];

      saveLocal(monitoringKey, monitoringEventsRef.current);
    };

    const handleVisibilityChange = () => {
      recordEvent(
        document.visibilityState === "hidden" ? "tab_hidden" : "tab_visible",
      );
    };

    const handleBlur = () => recordEvent("window_blur");
    const handleFocus = () => recordEvent("window_focus");

    document.addEventListener("visibilitychange", handleVisibilityChange);

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, [started, finished, restoring, monitoringKey]);

  // ==========================================
  // JAVOB TANLASH
  // ==========================================

  const selectAnswer = (answerIndex) => {
    if (
      finished ||
      sending ||
      seconds <= 0 ||
      !Number.isInteger(answerIndex) ||
      answerIndex < 0 ||
      answerIndex > 3
    ) {
      return;
    }

    const updatedAnswers = {
      ...answersRef.current,
      [current]: answerIndex,
    };

    answersRef.current = updatedAnswers;

    setAnswers(updatedAnswers);

    saveLocal(storageKey, {
      started: true,
      startedAt: startedAtRef.current,
      current,
      answers: updatedAnswers,
      finished: false,
    });
  };

  // ==========================================
  // NATIJANI BACKENDGA YUBORISH
  // ==========================================

  const sendResult = useCallback(async () => {
    if (!student?.id) {
      throw new Error("O'quvchi ID topilmadi!");
    }

    if (!Array.isArray(serverQuestions) || serverQuestions.length !== 20) {
      throw new Error("Test savollari yuklanmagan!");
    }

    if (!API_URL) {
      throw new Error("Backend manzili topilmadi!");
    }

    const finalAnswers = serverQuestions.map((_, index) =>
      answersRef.current[index] !== undefined
        ? answersRef.current[index]
        : null,
    );

    const response = await fetch(`${API_URL}/api/results/submit`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        answers: finalAnswers,
        monitoring_events: monitoringEventsRef.current,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.success) {
      const error = new Error(data?.message || "Natijani yuborishda xatolik!");

      error.sessionStatus = data?.status;
      error.status = response.status;

      throw error;
    }

    return data;
  }, [student?.id, serverQuestions, API_URL, getAuthHeaders]);

  // ==========================================
  // TESTNI YAKUNLASH
  // ==========================================

  const finishTest = useCallback(async () => {
    if (finishLock.current || !started || sent || !startedAtRef.current) {
      return;
    }

    finishLock.current = true;

    setFinished(true);
    setShowConfirm(false);
    setSending(true);
    setSendError("");

    saveLocal(storageKey, {
      started: true,
      startedAt: startedAtRef.current,
      current: currentRef.current,
      answers: answersRef.current,
      finished: true,
    });

    try {
      const data = await sendResult();

      setSent(true);

      saveLocal(resultKey, {
        sent: true,
        resultId: data.result?.id || null,
      });

      if (storageKey) {
        localStorage.removeItem(storageKey);
      }

      if (monitoringKey) {
        localStorage.removeItem(monitoringKey);
      }
    } catch (error) {
      console.error("SUBMIT ERROR:", error);

      if (error.sessionStatus === "expired") {
        setExpired(true);
      }

      setSendError(error.message || "Natijani yuborishda xatolik!");

      finishLock.current = false;
    } finally {
      setSending(false);
    }
  }, [started, sent, storageKey, resultKey, monitoringKey, sendResult]);

  // ==========================================
  // VAQTNI HISOBLASH
  // ==========================================

  useEffect(() => {
    if (!started || finished || !startedAt) {
      return;
    }

    const update = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);

      setSeconds(Math.max(0, TEST_DURATION - elapsed));
    };

    update();

    const interval = setInterval(update, 1000);

    return () => clearInterval(interval);
  }, [started, finished, startedAt]);

  // ==========================================
  // VAQT TUGASHI
  // ==========================================

  useEffect(() => {
    if (started && seconds <= 0 && !finished && !restoring) {
      finishTest();
    }
  }, [started, seconds, finished, restoring, finishTest]);

  // ==========================================
  // TESTNI BOSHLASH
  // ==========================================

  const handleStart = async () => {
    if (!student?.id || !student?.token || !storageKey) {
      setSendError("O'quvchi ma'lumotlari topilmadi. Qayta tizimga kiring!");
      return;
    }

    setSending(true);
    setSendError("");

    try {
      const session = await requestSession();

      const questions = session.questions;

      const serverStartedAt = new Date(session.started_at).getTime();

      const serverExpiresAt = new Date(session.expires_at).getTime();

      if (
        !Number.isFinite(serverStartedAt) ||
        !Number.isFinite(serverExpiresAt)
      ) {
        throw new Error("Server vaqt ma'lumotlari noto'g'ri!");
      }

      const remaining = Math.max(
        0,
        Math.ceil((serverExpiresAt - Date.now()) / 1000),
      );

      if (remaining <= 0) {
        setExpired(true);
        setFinished(true);
        return;
      }

      startedAtRef.current = serverStartedAt;
      answersRef.current = {};
      currentRef.current = 0;
      monitoringEventsRef.current = [];

      setServerQuestions(questions);
      setStartedAt(serverStartedAt);
      setAnswers({});
      setCurrent(0);
      setSeconds(remaining);

      setFinished(false);
      setSent(false);
      setShowConfirm(false);
      setExpired(false);

      finishLock.current = false;

      saveLocal(storageKey, {
        started: true,
        startedAt: serverStartedAt,
        current: 0,
        answers: {},
        finished: false,
      });

      if (monitoringKey) {
        localStorage.removeItem(monitoringKey);
      }

      setStarted(true);
    } catch (error) {
      console.error("START TEST ERROR:", error);

      setSendError(error.message || "Testni boshlashda xatolik!");
    } finally {
      setSending(false);
    }
  };

  // ==========================================
  // SAVOLLAR ORASIDA O'TISH
  // ==========================================

  const changeCurrent = (value) => {
    currentRef.current = value;
    setCurrent(value);
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (restoring) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9]">
        <div className="text-center">
          <LoaderCircle
            size={36}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-4 text-sm font-semibold text-slate-600">
            Test holati tiklanmoqda...
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // NATIJA SAQLANGAN
  // ==========================================

  if (sent) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">
          <CheckCircle size={45} className="mx-auto mb-5 text-green-600" />

          <h1 className="text-2xl font-bold text-slate-800">
            Test yakunlandi!
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            {student?.firstName} {student?.lastName}, ishtirokingiz uchun
            rahmat.
          </p>

          <div className="mt-7 rounded-2xl bg-green-50 p-5 text-sm text-green-700">
            Javoblaringiz muvaffaqiyatli saqlandi. Natijalar olimpiada
            yakunlangach e'lon qilinadi.
          </div>
        </div>
      </main>
    );
  }

  // ==========================================
  // VAQT TUGAGAN
  // ==========================================

  if (expired) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">
          <Clock3 size={44} className="mx-auto mb-5 text-red-500" />

          <h1 className="text-2xl font-bold text-slate-800">
            Test vaqti tugagan
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Ushbu test uchun ajratilgan 30 daqiqalik muddat yakunlandi. Testni
            qayta boshlash mumkin emas.
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // NATIJA YUBORILMAGAN
  // ==========================================

  if (finished) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">
          <AlertTriangle size={42} className="mx-auto mb-5 text-amber-500" />

          <h1 className="text-2xl font-bold text-slate-800">Test yakunlandi</h1>

          <p className="mt-3 text-sm text-slate-500">
            Natijangiz serverga hali yuborilmadi.
          </p>

          {sendError && (
            <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {sendError}
            </p>
          )}

          <button
            type="button"
            onClick={finishTest}
            disabled={sending}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white disabled:opacity-50"
          >
            {sending ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Yuborilmoqda...
              </>
            ) : (
              <>
                <Send size={18} />
                Natijani qayta yuborish
              </>
            )}
          </button>
        </div>
      </main>
    );
  }

  // ==========================================
  // TEST BOSHLANMAGAN
  // ==========================================

  if (!started) {
    return (
      <div>
        {sendError && (
          <div className="mx-auto mt-4 max-w-lg rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {sendError}
          </div>
        )}

        <TestIntro student={student} onStart={handleStart} loading={sending} />
      </div>
    );
  }

  // ==========================================
  // TEST INTERFEYSI
  // ==========================================

  const question = serverQuestions[current];

  if (!question) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
        <div className="text-center">
          <AlertTriangle size={40} className="mx-auto mb-4 text-red-500" />

          <p className="font-semibold text-slate-700">
            Test savollarini yuklashda xatolik yuz berdi.
          </p>
        </div>
      </main>
    );
  }

  const answeredCount = Object.keys(answers).filter(
    (key) => answers[key] !== undefined && answers[key] !== null,
  ).length;

  return (
    <main className="min-h-screen bg-[#f1f3f9] p-4 sm:p-7">
      <div className="mx-auto max-w-5xl space-y-6">
        <TestHeader
          student={student}
          currentQuestion={current + 1}
          totalQuestions={serverQuestions.length}
        />

        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
          <div className="space-y-5">
            <QuestionCard
              question={question}
              questionNumber={current + 1}
              selectedAnswer={answers[current]}
              onSelect={selectAnswer}
            />

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => changeCurrent(Math.max(0, current - 1))}
                disabled={current === 0}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
                Oldingi
              </button>

              {current === serverQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setShowConfirm(true)}
                  className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white"
                >
                  Yakunlash
                  <Send size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    changeCurrent(
                      Math.min(serverQuestions.length - 1, current + 1),
                    )
                  }
                  className="flex items-center gap-2 rounded-xl bg-[#5868bd] px-5 py-3 text-sm font-semibold text-white"
                >
                  Keyingi
                  <ChevronRight size={18} />
                </button>
              )}
            </div>
          </div>

          <aside className="space-y-4">
            <Timer seconds={seconds} />

            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-bold text-slate-800">
                Savollar holati
              </h3>

              <div className="grid grid-cols-5 gap-2">
                {serverQuestions.map((q, index) => (
                  <button
                    type="button"
                    key={index}
                    onClick={() => changeCurrent(index)}
                    className={`flex aspect-square items-center justify-center rounded-lg text-xs font-bold ${
                      current === index
                        ? "bg-[#5868bd] text-white"
                        : answers[index] !== undefined &&
                            answers[index] !== null
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">Javob berilgan:</p>

                <p className="mt-1 text-xl font-bold text-slate-800">
                  {answeredCount}/{serverQuestions.length}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {sendError && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-32px)] max-w-lg -translate-x-1/2 rounded-xl border border-red-100 bg-white p-4 text-sm text-red-600 shadow-xl">
          {sendError}
        </div>
      )}

      {/* TESTNI YAKUNLASH OYNASI */}

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-5">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <AlertCircle size={36} className="mb-4 text-amber-500" />

            <h2 className="text-lg font-bold text-slate-800">
              Testni yakunlaysizmi?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {answeredCount} ta savolga javob berdingiz. Javobsiz savollar:{" "}
              {serverQuestions.length - answeredCount} ta.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-600"
              >
                Davom etish
              </button>

              <button
                type="button"
                onClick={finishTest}
                disabled={sending}
                className="flex-1 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {sending ? "Yuborilmoqda..." : "Yakunlash"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}