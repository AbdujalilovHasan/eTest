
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

export default function TestSession({ student, questions }) {
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [seconds, setSeconds] = useState(1800);

  const [finished, setFinished] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState("");

  const startTime = useRef(null);
  const finishLock = useRef(false);

  // Natijani backendga yuborish
  const sendResult = async (durationSeconds) => {
    if (!student?.id) {
      throw new Error("O'quvchi ID raqami topilmadi!");
    }

    if (!Array.isArray(questions) || questions.length !== 20) {
      throw new Error("Test savollari noto'g'ri!");
    }

    const answerArray = questions.map((_, index) =>
      answers[index] !== undefined ? answers[index] : null
    );

    const safeQuestions = questions.map((question) => ({
      question: question.question,
      options: question.options,
      diagram: question.diagram || null,
    }));

    const response = await fetch(
      "http://localhost:5000/api/results/submit",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          student_id: student.id,
          answers: answerArray,
          questions: safeQuestions,
          duration_seconds: durationSeconds,
        }),
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.success) {
      throw new Error(
        data?.message || "Natijani saqlashda xatolik yuz berdi!"
      );
    }

    return data;
  };

  // Testni yakunlash va natijani yuborish
  const finishTest = useCallback(async () => {
    if (finishLock.current || !started || sent) return;

    finishLock.current = true;

    const elapsedSeconds = startTime.current
      ? Math.min(
          1800,
          Math.max(
            0,
            Math.floor((Date.now() - startTime.current) / 1000)
          )
        )
      : 0;

    setFinished(true);
    setShowConfirm(false);
    setSending(true);
    setSendError("");

    try {
      await sendResult(elapsedSeconds);
      setSent(true);
    } catch (error) {
      console.error("RESULT SUBMISSION ERROR:", error);

      setSendError(
        error.message || "Natijani yuborishda xatolik yuz berdi!"
      );

      // Qayta yuborishga ruxsat
      finishLock.current = false;
    } finally {
      setSending(false);
    }
  }, [started, sent, student, answers, questions]);

  // Taymer
  useEffect(() => {
    if (!started || finished) return;

    const interval = setInterval(() => {
      setSeconds((previous) => {
        if (previous <= 1) {
          clearInterval(interval);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [started, finished]);

  // Vaqt tugashi
  useEffect(() => {
    if (started && seconds === 0 && !finished) {
      finishTest();
    }
  }, [started, seconds, finished, finishTest]);

  // Javob tanlash
  const selectAnswer = (answerIndex) => {
    if (finished || sending) return;

    setAnswers((previous) => ({
      ...previous,
      [current]: answerIndex,
    }));
  };

  // Keyingi savol
  const nextQuestion = () => {
    if (current < questions.length - 1) {
      setCurrent((previous) => previous + 1);
    }
  };

  // Oldingi savol
  const previousQuestion = () => {
    if (current > 0) {
      setCurrent((previous) => previous - 1);
    }
  };

  // Testni boshlash
  const handleStart = () => {
    if (!Array.isArray(questions) || questions.length !== 20) {
      setSendError("Test savollari to'g'ri yuklanmagan!");
      return;
    }

    startTime.current = Date.now();
    setSeconds(1800);
    setStarted(true);
  };

  // Test boshlanishidan oldingi ekran
  if (!started) {
    return (
      <TestIntro
        student={student}
        onStart={handleStart}
      />
    );
  }

  // Test yakunlangan ekran
  if (finished) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">

          <div
            className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${
              sent ? "bg-green-50 text-green-600" : "bg-blue-50 text-blue-600"
            }`}
          >
            {sent ? (
              <CheckCircle size={38} />
            ) : (
              <Send size={36} />
            )}
          </div>

          <h1 className="text-2xl font-bold text-slate-800">
            Test yakunlandi!
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            {student?.firstName} {student?.lastName},
            ishtirokingiz uchun rahmat.
          </p>

          <div className="my-7 rounded-2xl bg-blue-50 p-6">
            <p className="text-sm font-medium text-slate-600">
              {sent
                ? "Javoblaringiz muvaffaqiyatli saqlandi."
                : "Javoblaringizni saqlash jarayoni."}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Natijalar olimpiada yakunlangach e'lon qilinadi.
            </p>
          </div>

          {sending && (
            <div className="flex items-center justify-center gap-2 text-sm text-blue-600">
              <LoaderCircle className="animate-spin" size={18} />
              Natijalar yuborilmoqda...
            </div>
          )}

          {sent && (
            <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
              <p className="font-semibold">
                Natijalar muvaffaqiyatli saqlandi!
              </p>
            </div>
          )}

          {sendError && (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
              <div className="flex items-center justify-center gap-2 font-semibold">
                <AlertTriangle size={18} />
                Yuborishda xatolik!
              </div>

              <p className="mt-2 text-xs">
                {sendError}
              </p>

              <p className="mt-2 text-xs">
                Natijani qayta yuborishingiz mumkin.
              </p>

              <button
                type="button"
                onClick={finishTest}
                disabled={sending}
                className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {sending ? "Yuborilmoqda..." : "Qayta yuborish"}
              </button>
            </div>
          )}

        </div>
      </main>
    );
  }

  const question = questions[current];
  const answeredCount = Object.keys(answers).length;

  return (
    <main className="min-h-screen bg-[#f1f3f9] p-4 sm:p-7">

      <div className="mx-auto max-w-5xl space-y-6">

        <TestHeader
          student={student}
          currentQuestion={current + 1}
          totalQuestions={questions.length}
        />

        <div className="grid gap-4 md:grid-cols-[1fr_220px]">

          {/* Asosiy test qismi */}
          <div className="space-y-5">

            <QuestionCard
              question={question}
              questionNumber={current + 1}
              selectedAnswer={answers[current]}
              onSelect={selectAnswer}
            />

            {/* Navigatsiya */}
            <div className="flex items-center justify-between gap-3">

              <button
                type="button"
                onClick={previousQuestion}
                disabled={current === 0}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
                Oldingi
              </button>

              {current === questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setShowConfirm(true)}
                  className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
                >
                  Yakunlash
                  <Send size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="flex items-center gap-2 rounded-xl bg-[#5868bd] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4658ac]"
                >
                  Keyingi
                  <ChevronRight size={18} />
                </button>
              )}

            </div>
          </div>

          {/* Yon panel */}
          <aside className="space-y-4">

            <Timer
              seconds={seconds}
              onTimeUp={finishTest}
            />

            {/* Savollar holati */}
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
                    className={`flex aspect-square items-center justify-center rounded-lg text-xs font-bold transition ${
                      current === index
                        ? "bg-[#5868bd] text-white"
                        : answers[index] !== undefined
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  Javob berilgan:
                </p>

                <p className="mt-1 text-xl font-bold text-slate-800">
                  {answeredCount}/{questions.length}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Testni yakunlash tasdig'i */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-5">

          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">

            <AlertCircle
              size={36}
              className="mb-4 text-amber-500"
            />

            <h2 className="text-lg font-bold text-slate-800">
              Testni yakunlaysizmi?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {answeredCount} ta savolga javob berdingiz.
              Javobsiz savollar:{" "}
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
