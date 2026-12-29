const supabase = require("../config/supabase");
const answerKeys = require("../data/answerKeys");

const TEST_DURATION = 1800;

const ALLOWED_EVENTS = new Set([
  "tab_hidden",
  "tab_visible",
  "window_blur",
  "window_focus",
]);

// ==========================================
// TESTNI BOSHLASH
// ==========================================

const startTest = async (req, res) => {
  try {
    const { student_id } = req.body;

    if (!student_id) {
      return res.status(400).json({
        success: false,
        message: "O'quvchi ID ko'rsatilmagan!",
      });
    }

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id")
      .eq("id", student_id)
      .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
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

    const studentId = String(student.id);

    // Avval boshlangan sessiya bormi?
    const { data: existingSession, error: sessionError } = await supabase
      .from("test_sessions")
      .select("*")
      .eq("student_id", studentId)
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

      if (existingSession.status === "expired" || now >= expiresAt) {
        await supabase
          .from("test_sessions")
          .update({
            status: "expired",
            updated_at: new Date().toISOString(),
          })
          .eq("student_id", studentId);

        return res.status(409).json({
          success: false,
          status: "expired",
          message: "Test uchun ajratilgan vaqt tugagan!",
        });
      }

      // Oldingi sessiyani davom ettirish
      return res.json({
        success: true,
        resumed: true,
        session: {
          started_at: existingSession.started_at,
          expires_at: existingSession.expires_at,
          status: existingSession.status,
        },
      });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + TEST_DURATION * 1000);

    const { data: session, error: insertError } = await supabase
      .from("test_sessions")
      .insert({
        student_id: studentId,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        status: "in_progress",
      })
      .select("*")
      .single();

    if (insertError) {
      // Bir vaqtda ikki marta bosish holati
      if (insertError.code === "23505") {
        const { data: savedSession } = await supabase
          .from("test_sessions")
          .select("*")
          .eq("student_id", studentId)
          .maybeSingle();

        if (savedSession) {
          return res.json({
            success: true,
            resumed: true,
            session: {
              started_at: savedSession.started_at,
              expires_at: savedSession.expires_at,
              status: savedSession.status,
            },
          });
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
    const { student_id, answers, questions, monitoring_events = [] } = req.body;

    if (!student_id || !Array.isArray(answers) || !Array.isArray(questions)) {
      return res.status(400).json({
        success: false,
        message: "Test ma'lumotlari noto'g'ri!",
      });
    }

    if (answers.length !== 20 || questions.length !== 20) {
      return res.status(400).json({
        success: false,
        message: "Test 20 ta savoldan iborat bo'lishi kerak!",
      });
    }

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id, grade")
      .eq("id", student_id)
      .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    // Serverdagi test sessiyasini tekshirish
    const studentId = String(student.id);

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .select("*")
      .eq("student_id", studentId)
      .maybeSingle();

    if (sessionError) throw sessionError;

    if (!session) {
      return res.status(409).json({
        success: false,
        message: "Test sessiyasi topilmadi. Testni qayta boshlash mumkin emas.",
      });
    }

    if (session.status === "submitted") {
      return res.status(409).json({
        success: false,
        message: "Siz bu testni avval topshirgansiz!",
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

    if (session.status === "expired" || now > expiresAt) {
      await supabase
        .from("test_sessions")
        .update({
          status: "expired",
          updated_at: new Date().toISOString(),
        })
        .eq("student_id", studentId);

      return res.status(409).json({
        success: false,
        status: "expired",
        message: "Test vaqti tugagan. Natijani yuborish muddati o'tgan!",
      });
    }

    // Vaqtni mijoz yuborgan qiymatdan emas, serverdan olamiz
    const durationSeconds = Math.min(
      TEST_DURATION,
      Math.max(0, Math.floor((now - startedAt) / 1000)),
    );

    let group;

    if (student.grade >= 1 && student.grade <= 4) {
      group = "primary";
    } else if (student.grade >= 5 && student.grade <= 8) {
      group = "middle";
    } else if (student.grade >= 9 && student.grade <= 11) {
      group = "senior";
    } else {
      return res.status(400).json({
        success: false,
        message: "O'quvchining sinfi noto'g'ri!",
      });
    }

    const correctKey = answerKeys[group];

    if (!Array.isArray(correctKey) || correctKey.length !== 20) {
      console.error("ANSWER KEY ERROR:", group);

      return res.status(500).json({
        success: false,
        message: "Test javoblari kalitida xatolik!",
      });
    }

    const checkedAnswers = [];

    for (let i = 0; i < 20; i++) {
      const selected = answers[i];
      const question = questions[i];

      if (
        !question ||
        typeof question.question !== "string" ||
        !Array.isArray(question.options) ||
        question.options.length !== 4
      ) {
        return res.status(400).json({
          success: false,
          message: `${i + 1}-savol ma'lumotlari noto'g'ri!`,
        });
      }

      if (
        selected !== null &&
        (!Number.isInteger(selected) || selected < 0 || selected > 3)
      ) {
        return res.status(400).json({
          success: false,
          message: `${i + 1}-savol javobi noto'g'ri!`,
        });
      }

      const correct = correctKey[i];

      checkedAnswers.push({
        question_number: i + 1,
        question_text: question.question,
        options: question.options,
        selected_answer: selected,
        correct_answer: correct,
        is_correct: selected === correct,
        diagram: question.diagram || null,
      });
    }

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
          message: "Siz bu testni avval topshirgansiz!",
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

    // Monitoring hodisalari
    if (Array.isArray(monitoring_events)) {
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
          student_id: studentId,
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
    }

    // Sessiyani topshirilgan deb belgilash
    const { error: updateSessionError } = await supabase
      .from("test_sessions")
      .update({
        status: "submitted",
        submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("student_id", studentId);

    if (updateSessionError) {
      console.error("SESSION UPDATE ERROR:", updateSessionError);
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

module.exports = {
  startTest,
  submitTest,
};