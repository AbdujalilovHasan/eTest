import { useState, useEffect, useCallback, useRef } from "react";

import {
  ChevronLeft,
  ChevronRight,
  Send,
  AlertCircle,
  CheckCircle,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import TestIntro from "./TestIntro";
import TestHeader from "./TestHeader";
import Timer from "./Timer";
import QuestionCard from "./QuestionCard";

const TEST_DURATION = 1800;
const MAX_MONITORING_EVENTS = 100;

export default function TestSession({ student, questions }) {
  const API_URL = import.meta.env.VITE_API_URL;

  const storageKey = student?.id ? `winter_olympiad_test_${student.id}` : null;

  const resultKey = student?.id ? `winter_olympiad_result_${student.id}` : null;

  const monitoringKey = student?.id
    ? `winter_olympiad_monitoring_${student.id}`
    : null;

  const [restoring, setRestoring] = useState(true);
  const [started, setStarted] = useState(false);
  const [startedAt, setStartedAt] = useState(null);

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [seconds, setSeconds] = useState(TEST_DURATION);

  const [finished, setFinished] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const [showConfirm, setShowConfirm] = useState(false);
  const [sendError, setSendError] = useState("");

  const finishLock = useRef(false);
  const answersRef = useRef({});
  const startedAtRef = useRef(null);
  const monitoringEventsRef = useRef([]);

  // LOCAL STORAGE YORDAMCHI FUNKSIYA

  const saveLocal = (key, value) => {
    if (!key) return;

    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("LOCAL STORAGE ERROR:", error);
    }
  };

  // 1. OLDINGI TESTNI TIKLASH

  useEffect(() => {
    if (!storageKey || !resultKey) {
      setRestoring(false);
      return;
    }

    try {
      const savedResult = localStorage.getItem(resultKey);

      if (savedResult) {
        const result = JSON.parse(savedResult);

        if (result?.sent === true) {
          setSent(true);
          setFinished(true);
          setStarted(true);
          setRestoring(false);
          return;
        }
      }

      // Monitoring hodisalarini tiklash
      if (monitoringKey) {
        const savedEvents = localStorage.getItem(monitoringKey);

        if (savedEvents) {
          const parsedEvents = JSON.parse(savedEvents);

          if (Array.isArray(parsedEvents)) {
            monitoringEventsRef.current = parsedEvents.slice(
              0,
              MAX_MONITORING_EVENTS,
            );
          }
        }
      }

      const saved = localStorage.getItem(storageKey);

      if (saved) {
        const data = JSON.parse(saved);

        if (
          data.started === true &&
          Number.isFinite(data.startedAt) &&
          data.startedAt > 0
        ) {
          const savedAnswers =
            data.answers &&
            typeof data.answers === "object" &&
            !Array.isArray(data.answers)
              ? data.answers
              : {};

          const elapsed = Math.floor((Date.now() - data.startedAt) / 1000);

          const remaining = Math.max(0, TEST_DURATION - elapsed);

          startedAtRef.current = data.startedAt;
          answersRef.current = savedAnswers;

          setStartedAt(data.startedAt);
          setAnswers(savedAnswers);

          setCurrent(
            Math.min(
              Math.max(0, Number(data.current) || 0),
              Math.max(0, questions.length - 1),
            ),
          );

          setSeconds(remaining);
          setStarted(true);
          setFinished(data.finished === true);
        }
      }
    } catch (error) {
      console.error("RESTORE ERROR:", error);
    }

    setRestoring(false);
  }, [storageKey, resultKey, monitoringKey, questions.length]);

  // 2. TEST HOLATINI SAQLASH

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

  // 3. MONITORING HODISALARINI QAYD ETISH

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
      if (document.visibilityState === "hidden") {
        recordEvent("tab_hidden");
      } else {
        recordEvent("tab_visible");
      }
    };

    const handleBlur = () => {
      recordEvent("window_blur");
    };

    const handleFocus = () => {
      recordEvent("window_focus");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, [started, finished, restoring, monitoringKey]);

  // 4. JAVOB TANLASH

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

    if (storageKey && startedAtRef.current) {
      saveLocal(storageKey, {
        started: true,
        startedAt: startedAtRef.current,
        current,
        answers: updatedAnswers,
        finished: false,
      });
    }
  };

  // 5. NATIJANI BACKENDGA YUBORISH

  const sendResult = useCallback(
    async (duration) => {
      if (!student?.id) {
        throw new Error("O'quvchi ID topilmadi!");
      }

      if (!Array.isArray(questions) || questions.length !== 20) {
        throw new Error("Test savollari noto'g'ri!");
      }

      if (!API_URL) {
        throw new Error("Backend manzili topilmadi!");
      }

      const finalAnswers = questions.map((_, index) =>
        answersRef.current[index] !== undefined
          ? answersRef.current[index]
          : null,
      );

      const safeQuestions = questions.map((question) => ({
        question: question.question,
        options: question.options,
        diagram: question.diagram || null,
      }));

      const response = await fetch(
        `${API_URL.replace(/\/+$/, "")}/api/results/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            student_id: student.id,
            answers: finalAnswers,
            questions: safeQuestions,
            duration_seconds: duration,

            // Monitoring hodisalari
            monitoring_events: monitoringEventsRef.current,
          }),
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Natijani yuborishda xatolik!");
      }

      return data;
    },
    [student, questions, API_URL],
  );

  // 6. TESTNI YAKUNLASH

  const finishTest = useCallback(async () => {
    if (finishLock.current || !started || sent || !startedAtRef.current) {
      return;
    }

    finishLock.current = true;

    const elapsed = Math.min(
      TEST_DURATION,
      Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)),
    );

    setFinished(true);
    setShowConfirm(false);
    setSending(true);
    setSendError("");

    saveLocal(storageKey, {
      started: true,
      startedAt: startedAtRef.current,
      current,
      answers: answersRef.current,
      finished: true,
    });

    try {
      const data = await sendResult(elapsed);

      setSent(true);

      // Natija yuborilganini belgilash
      saveLocal(resultKey, {
        sent: true,
        resultId: data.result?.id || null,
      });

      // Test ma'lumotlarini tozalash
      if (storageKey) {
        localStorage.removeItem(storageKey);
      }

      if (monitoringKey) {
        localStorage.removeItem(monitoringKey);
      }
    } catch (error) {
      console.error("SUBMIT ERROR:", error);

      setSendError(error.message || "Natijani yuborishda xatolik!");

      finishLock.current = false;
    } finally {
      setSending(false);
    }
  }, [
    started,
    sent,
    current,
    storageKey,
    resultKey,
    monitoringKey,
    sendResult,
  ]);

  // 7. VAQTNI HISOBLASH

  useEffect(() => {
    if (!started || finished || !startedAt) {
      return;
    }

    const update = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);

      const remaining = Math.max(0, TEST_DURATION - elapsed);

      setSeconds(remaining);
    };

    update();

    const interval = setInterval(update, 1000);

    return () => clearInterval(interval);
  }, [started, finished, startedAt]);

  // 8. VAQT TUGASHI

  useEffect(() => {
    if (started && seconds <= 0 && !finished && !restoring) {
      finishTest();
    }
  }, [started, seconds, finished, restoring, finishTest]);

  // 9. TESTNI BOSHLASH

  const handleStart = () => {
    if (!student?.id || !storageKey) {
      setSendError("O'quvchi ma'lumotlari topilmadi!");
      return;
    }

    if (!Array.isArray(questions) || questions.length !== 20) {
      setSendError("Test savollari noto'g'ri yuklangan!");
      return;
    }

    const now = Date.now();

    startedAtRef.current = now;
    answersRef.current = {};
    monitoringEventsRef.current = [];

    setStartedAt(now);
    setAnswers({});
    setCurrent(0);
    setSeconds(TEST_DURATION);

    setFinished(false);
    setSent(false);
    setSending(false);
    setSendError("");
    setShowConfirm(false);

    finishLock.current = false;

    saveLocal(storageKey, {
      started: true,
      startedAt: now,
      current: 0,
      answers: {},
      finished: false,
    });

    if (monitoringKey) {
      localStorage.removeItem(monitoringKey);
    }

    setStarted(true);
  };

  // 10. KUTISH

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

  // 11. NATIJA SAQLANGAN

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

  // 12. TEST YAKUNLANGAN, LEKIN NATIJA YUBORILMAGAN

  if (finished) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">
          <AlertTriangle size={42} className="mx-auto mb-5 text-amber-500" />

          <h1 className="text-2xl font-bold text-slate-800">
            Test yakunlandi!
          </h1>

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

  // 13. TEST BOSHLANMAGAN

  if (!started) {
    return <TestIntro student={student} onStart={handleStart} />;
  }

  // 14. TEST INTERFEYSI

  const question = questions[current];

  const answeredCount = Object.keys(answers).filter(
    (key) => answers[key] !== undefined && answers[key] !== null,
  ).length;

  return (
    <main className="min-h-screen bg-[#f1f3f9] p-4 sm:p-7">
      <div className="mx-auto max-w-5xl space-y-6">
        <TestHeader
          student={student}
          currentQuestion={current + 1}
          totalQuestions={questions.length}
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
                onClick={() => setCurrent((value) => Math.max(0, value - 1))}
                disabled={current === 0}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
                Oldingi
              </button>

              {current === questions.length - 1 ? (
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
                    setCurrent((value) =>
                      Math.min(questions.length - 1, value + 1),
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
                {questions.map((q, index) => (
                  <button
                    type="button"
                    key={q.id ?? index}
                    onClick={() => setCurrent(index)}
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
                  {answeredCount}/{questions.length}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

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
              {questions.length - answeredCount} ta.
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
                Yakunlash
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}