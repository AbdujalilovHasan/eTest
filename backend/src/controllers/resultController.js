const supabase = require("../config/supabase");
const answerKeys = require("../data/answerKeys");
const questionBank = require("../data/questionBank");

const TEST_DURATION = 1800;

const ALLOWED_EVENTS = new Set([
  "tab_hidden",
  "tab_visible",
  "window_blur",
  "window_focus",
]);

// ==========================================
// O'QUVCHI GURUHINI ANIQLASH
// ==========================================

const getStudentGroup = (grade) => {
  if (grade >= 1 && grade <= 4) return "primary";
  if (grade >= 5 && grade <= 8) return "middle";
  if (grade >= 9 && grade <= 11) return "senior";

  return null;
};

// ==========================================
// FRONTENDGA YUBORILADIGAN SAVOLLAR
// ==========================================

const getPublicQuestions = (group) => {
  const questions = questionBank[group];

  if (!Array.isArray(questions) || questions.length !== 20) {
    throw new Error(`QUESTION BANK ERROR: ${group}`);
  }

  return questions.map((item) => ({
    question: item.question,
    options: item.options,
    diagram: item.diagram || null,
  }));
};

// ==========================================
// TESTNI BOSHLASH
// ==========================================

const startTest = async (req, res) => {
  try {
    const studentId = String(req.studentId || "");

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Tizimga kirish talab qilinadi!",
      });
    }

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id, grade")
      .eq("id", studentId)
      .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    const group = getStudentGroup(Number(student.grade));

    if (!group) {
      return res.status(400).json({
        success: false,
        message: "O'quvchining sinfi noto'g'ri!",
      });
    }

    const questions = getPublicQuestions(group);
    const correctKey = answerKeys[group];

    if (
      !Array.isArray(correctKey) ||
      correctKey.length !== questions.length ||
      correctKey.some(
        (answer) => !Number.isInteger(answer) || answer < 0 || answer > 3,
      )
    ) {
      throw new Error(`ANSWER KEY ERROR: ${group}`);
    }

    // Avval natija topshirilganmi?
    const { data: existingResult, error: resultCheckError } = await supabase
      .from("test_results")
      .select("id")
      .eq("student_id", student.id)
      .limit(1)
      .maybeSingle();

    if (resultCheckError) throw resultCheckError;

    if (existingResult) {
      return res.status(409).json({
        success: false,
        status: "submitted",
        message: "Siz testni avval topshirgansiz!",
      });
    }

    // Avvalgi sessiyani tekshirish
    const { data: existingSession, error: sessionError } = await supabase
      .from("test_sessions")
      .select("*")
      .eq("student_id", student.id)
      .maybeSingle();

    if (sessionError) throw sessionError;

    if (existingSession) {
      const now = Date.now();
      const expiresAt = new Date(existingSession.expires_at).getTime();

      if (existingSession.status === "submitted") {
        return res.status(409).json({
          success: false,
          status: "submitted",
          message: "Test avval topshirilgan!",
        });
      }

      if (
        existingSession.status === "expired" ||
        !Number.isFinite(expiresAt) ||
        now >= expiresAt
      ) {
        await supabase
          .from("test_sessions")
          .update({
            status: "expired",
            updated_at: new Date().toISOString(),
          })
          .eq("student_id", student.id);

        return res.status(409).json({
          success: false,
          status: "expired",
          message: "Test uchun ajratilgan vaqt tugagan!",
        });
      }

      if (existingSession.status !== "in_progress") {
        return res.status(409).json({
          success: false,
          message: "Test sessiyasi holati noto'g'ri!",
        });
      }

      return res.json({
        success: true,
        resumed: true,
        session: {
          started_at: existingSession.started_at,
          expires_at: existingSession.expires_at,
          status: existingSession.status,
        },
        questions,
      });
    }

    // Yangi sessiya yaratish
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + TEST_DURATION * 1000);

    const { data: session, error: insertError } = await supabase
      .from("test_sessions")
      .insert({
        student_id: student.id,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        status: "in_progress",
      })
      .select("*")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        const { data: savedSession, error: savedError } = await supabase
          .from("test_sessions")
          .select("*")
          .eq("student_id", student.id)
          .maybeSingle();

        if (savedError) throw savedError;

        if (savedSession) {
          const savedExpiresAt = new Date(savedSession.expires_at).getTime();

          if (savedSession.status === "submitted") {
            return res.status(409).json({
              success: false,
              status: "submitted",
              message: "Test avval topshirilgan!",
            });
          }

          if (
            savedSession.status === "expired" ||
            !Number.isFinite(savedExpiresAt) ||
            Date.now() >= savedExpiresAt
          ) {
            await supabase
              .from("test_sessions")
              .update({
                status: "expired",
                updated_at: new Date().toISOString(),
              })
              .eq("student_id", student.id);

            return res.status(409).json({
              success: false,
              status: "expired",
              message: "Test vaqti tugagan!",
            });
          }

          if (savedSession.status === "in_progress") {
            return res.json({
              success: true,
              resumed: true,
              session: {
                started_at: savedSession.started_at,
                expires_at: savedSession.expires_at,
                status: savedSession.status,
              },
              questions,
            });
          }
        }
      }

      throw insertError;
    }

    return res.status(201).json({
      success: true,
      resumed: false,
      session: {
        started_at: session.started_at,
        expires_at: session.expires_at,
        status: session.status,
      },
      questions,
    });
  } catch (error) {
    console.error("START TEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Testni boshlashda server xatoligi!",
    });
  }
};

// ==========================================
// TEST NATIJASINI YUBORISH
// ==========================================

const submitTest = async (req, res) => {
  try {
    const studentId = String(req.studentId || "");
    const { answers, monitoring_events = [] } = req.body;

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Tizimga kirish talab qilinadi!",
      });
    }

    if (!Array.isArray(answers) || answers.length !== 20) {
      return res.status(400).json({
        success: false,
        message: "20 ta javob yuborilishi kerak!",
      });
    }

    if (!Array.isArray(monitoring_events)) {
      return res.status(400).json({
        success: false,
        message: "Monitoring ma'lumotlari noto'g'ri!",
      });
    }

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id, grade")
      .eq("id", studentId)
      .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    const group = getStudentGroup(Number(student.grade));

    if (!group) {
      return res.status(400).json({
        success: false,
        message: "O'quvchining sinfi noto'g'ri!",
      });
    }

    const questions = questionBank[group];
    const correctKey = answerKeys[group];

    if (
      !Array.isArray(questions) ||
      questions.length !== 20 ||
      !Array.isArray(correctKey) ||
      correctKey.length !== 20
    ) {
      throw new Error(`QUESTION DATA ERROR: ${group}`);
    }

    for (let i = 0; i < answers.length; i++) {
      const selected = answers[i];

      if (
        selected !== null &&
        (!Number.isInteger(selected) || selected < 0 || selected > 3)
      ) {
        return res.status(400).json({
          success: false,
          message: `${i + 1}-savol javobi noto'g'ri!`,
        });
      }
    }

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .select("*")
      .eq("student_id", student.id)
      .maybeSingle();

    if (sessionError) throw sessionError;

    if (!session) {
      return res.status(409).json({
        success: false,
        message: "Test sessiyasi topilmadi!",
      });
    }

    if (session.status === "submitted") {
      return res.status(409).json({
        success: false,
        status: "submitted",
        message: "Siz testni avval topshirgansiz!",
      });
    }

    if (session.status !== "in_progress") {
      return res.status(409).json({
        success: false,
        status: session.status,
        message: "Test sessiyasi faol emas!",
      });
    }

    const now = Date.now();
    const startedAt = new Date(session.started_at).getTime();
    const expiresAt = new Date(session.expires_at).getTime();

    if (!Number.isFinite(startedAt) || !Number.isFinite(expiresAt)) {
      return res.status(500).json({
        success: false,
        message: "Test sessiyasi vaqti noto'g'ri!",
      });
    }

    if (now >= expiresAt) {
      await supabase
        .from("test_sessions")
        .update({
          status: "expired",
          updated_at: new Date().toISOString(),
        })
        .eq("student_id", student.id);

      return res.status(409).json({
        success: false,
        status: "expired",
        message: "Test vaqti tugagan!",
      });
    }

    const durationSeconds = Math.min(
      TEST_DURATION,
      Math.max(0, Math.floor((now - startedAt) / 1000)),
    );

    const checkedAnswers = questions.map((question, index) => {
      const selected = answers[index];
      const correct = correctKey[index];

      if (!Number.isInteger(correct) || correct < 0 || correct > 3) {
        throw new Error(`INVALID ANSWER KEY: ${group}, ${index}`);
      }

      return {
        question_number: index + 1,
        question_text: question.question,
        options: question.options,
        selected_answer: selected,
        correct_answer: correct,
        is_correct: selected === correct,
        diagram: question.diagram || null,
      };
    });

    const correctCount = checkedAnswers.filter(
      (item) => item.is_correct,
    ).length;

    const unansweredCount = checkedAnswers.filter(
      (item) => item.selected_answer === null,
    ).length;

    const wrongCount = 20 - correctCount - unansweredCount;

    const { data: subject, error: subjectError } = await supabase
      .from("subjects")
      .select("id")
      .eq("slug", "mathematics")
      .maybeSingle();

    if (subjectError) throw subjectError;

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Matematika fani topilmadi!",
      });
    }

    const { data: result, error: resultError } = await supabase
      .from("test_results")
      .insert({
        student_id: student.id,
        subject_id: subject.id,
        total_questions: 20,
        correct_answers: correctCount,
        wrong_answers: wrongCount,
        unanswered: unansweredCount,
        duration_seconds: durationSeconds,
      })
      .select("id")
      .single();

    if (resultError) {
      console.error("RESULT INSERT ERROR:", resultError);

      if (resultError.code === "23505") {
        return res.status(409).json({
          success: false,
          status: "submitted",
          message: "Siz testni avval topshirgansiz!",
        });
      }

      throw resultError;
    }

    const answerRecords = checkedAnswers.map((item) => ({
      result_id: result.id,
      ...item,
    }));

    const { error: answersError } = await supabase
      .from("test_answers")
      .insert(answerRecords);

    if (answersError) {
      console.error("ANSWERS INSERT ERROR:", answersError);

      await supabase.from("test_results").delete().eq("id", result.id);

      return res.status(500).json({
        success: false,
        message: "Savol javoblarini saqlashda xatolik!",
      });
    }

    const safeEvents = monitoring_events
      .slice(0, 100)
      .filter(
        (event) =>
          event &&
          ALLOWED_EVENTS.has(event.type) &&
          Number.isInteger(event.at_seconds) &&
          event.at_seconds >= 0 &&
          event.at_seconds <= TEST_DURATION,
      )
      .map((event) => ({
        result_id: String(result.id),
        student_id: String(student.id),
        event_type: event.type,
        at_seconds: event.at_seconds,
      }));

    if (safeEvents.length > 0) {
      const { error: monitoringError } = await supabase
        .from("test_monitoring_events")
        .insert(safeEvents);

      if (monitoringError) {
        console.error("MONITORING INSERT ERROR:", monitoringError);
      }
    }

    const { error: updateSessionError } = await supabase
      .from("test_sessions")
      .update({
        status: "submitted",
        submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("student_id", student.id)
      .eq("status", "in_progress");

    if (updateSessionError) {
      console.error("SESSION UPDATE ERROR:", updateSessionError);

      return res.status(500).json({
        success: false,
        message: "Test sessiyasini yakunlashda xatolik!",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Test muvaffaqiyatli yakunlandi!",
      result: {
        id: result.id,
        total_questions: 20,
        correct_answers: correctCount,
        wrong_answers: wrongCount,
        unanswered: unansweredCount,
        duration_seconds: durationSeconds,
      },
    });
  } catch (error) {
    console.error("SUBMIT TEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Serverda kutilmagan xatolik yuz berdi!",
    });
  }
};

// ==========================================
// O'QUVCHINING SHAXSIY TEST NATIJASI
// ==========================================

const getMyResult = async (req, res) => {
  try {
    const studentId = String(req.studentId || "");

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Tizimga kirish talab qilinadi!",
      });
    }

    const { data: result, error: resultError } = await supabase
      .from("test_results")
      .select(
        "id, total_questions, correct_answers, wrong_answers, unanswered, duration_seconds, subject_id",
      )
      .eq("student_id", studentId)
      .limit(1)
      .maybeSingle();

    if (resultError) throw resultError;

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .select("status, started_at, expires_at, submitted_at")
      .eq("student_id", studentId)
      .maybeSingle();

    if (sessionError) throw sessionError;

    let status = "not_started";

    if (result || session?.status === "submitted") {
      status = "submitted";
    } else if (session?.status === "in_progress") {
      const expiresAt = new Date(session.expires_at).getTime();

      if (Number.isFinite(expiresAt) && Date.now() >= expiresAt) {
        status = "expired";
      } else {
        status = "in_progress";
      }
    } else if (session?.status === "expired") {
      status = "expired";
    }

    return res.json({
      success: true,
      status,
      result: result || null,
      session: session || null,
    });
  } catch (error) {
    console.error("GET MY RESULT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Natijani olishda xatolik!",
    });
  }
};

module.exports = {
  startTest,
  submitTest,
  getMyResult,
};