const supabase = require("../config/supabase");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

// ==========================================
// ADMIN LOGIN
// ==========================================

// ==========================================
// ADMIN LOGIN
// ==========================================

const adminLogin = (req, res) => {
  try {
    const { password } = req.body || {};
    const adminPassword = process.env.ADMIN_PASSWORD;

    // Xavfsiz diagnostika: parolning o'zi chiqarilmaydi
    console.log("--------------------------------");
    console.log("ADMIN LOGIN DIAGNOSTIKA");
    console.log("ADMIN_PASSWORD mavjud:", Boolean(adminPassword));
    console.log("ADMIN_PASSWORD uzunligi:", adminPassword?.length || 0);
    console.log("Kiritilgan parol uzunligi:", String(password || "").length);
    console.log("--------------------------------");

    if (typeof password !== "string" || !adminPassword) {
      return res.status(400).json({
        success: false,
        message: "Parol kiritilmagan yoki admin sozlamasi mavjud emas!",
      });
    }

    const inputBuffer = Buffer.from(password, "utf8");
    const adminBuffer = Buffer.from(adminPassword, "utf8");

    const isValid =
      inputBuffer.length === adminBuffer.length &&
      crypto.timingSafeEqual(inputBuffer, adminBuffer);

    if (!isValid) {
      console.log("ADMIN LOGIN: Parol mos kelmadi!");

      return res.status(401).json({
        success: false,
        message: "Admin paroli noto'g'ri!",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET sozlamasi mavjud emas!");
    }

    const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET, {
      expiresIn: "8h",
    });

    console.log("ADMIN LOGIN: Muvaffaqiyatli!");

    return res.json({
      success: true,
      token,
      message: "Admin tizimiga muvaffaqiyatli kirildi!",
    });
  } catch (error) {
    console.error("ADMIN LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Tizimga kirishda server xatoligi!",
    });
  }
};

// ==========================================
// BARCHA O'QUVCHILAR VA TEST HOLATLARI
// ==========================================

const getStudents = async (req, res) => {
  try {
    const { data: students, error: studentsError } = await supabase
      .from("students")
      .select(
        `
        id,
        full_name,
        grade,
        phone,
        created_at,
        test_results (
          id,
          total_questions,
          correct_answers,
          wrong_answers,
          unanswered,
          duration_seconds,
          created_at,
          subjects (
            name
          )
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (studentsError) throw studentsError;

    const { data: sessions, error: sessionsError } = await supabase.from(
      "test_sessions",
    ).select(`
        student_id,
        started_at,
        expires_at,
        status,
        submitted_at
      `);

    if (sessionsError) throw sessionsError;

    const sessionMap = new Map(
      (sessions || []).map((session) => [String(session.student_id), session]),
    );

    const now = Date.now();

    const enrichedStudents = (students || []).map((student) => {
      const results = student.test_results || [];
      const session = sessionMap.get(String(student.id));

      let testStatus = "not_started";

      if (results.length > 0) {
        testStatus = "submitted";
      } else if (session) {
        const expiresAt = new Date(session.expires_at).getTime();

        if (session.status === "submitted") {
          testStatus = "expired";
        } else if (
          session.status === "expired" ||
          !Number.isFinite(expiresAt) ||
          now >= expiresAt
        ) {
          testStatus = "expired";
        } else {
          testStatus = "in_progress";
        }
      }

      return {
        ...student,
        test_status: testStatus,
        test_session: session || null,
      };
    });

    return res.json({
      success: true,
      count: enrichedStudents.length,
      students: enrichedStudents,
    });
  } catch (error) {
    console.error("GET STUDENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "O'quvchilar ro'yxatini olishda xatolik!",
    });
  }
};

// ==========================================
// BITTA O'QUVCHINING BATAFSIL MA'LUMOTI
// ==========================================

const getStudentDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "O'quvchi ID ko'rsatilmagan!",
      });
    }

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select(
        `
        id,
        full_name,
        grade,
        phone,
        created_at
      `,
      )
      .eq("id", id)
      .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    const { data: results, error: resultsError } = await supabase
      .from("test_results")
      .select(
        `
        id,
        student_id,
        subject_id,
        total_questions,
        correct_answers,
        wrong_answers,
        unanswered,
        duration_seconds,
        created_at
      `,
      )
      .eq("student_id", id)
      .order("created_at", { ascending: false });

    if (resultsError) throw resultsError;

    const subjectIds = [
      ...new Set(
        (results || []).map((result) => result.subject_id).filter(Boolean),
      ),
    ];

    let subjects = [];

    if (subjectIds.length > 0) {
      const { data, error } = await supabase
        .from("subjects")
        .select("id, name")
        .in("id", subjectIds);

      if (error) throw error;

      subjects = data || [];
    }

    const resultIds = (results || []).map((result) => result.id);

    let answers = [];

    if (resultIds.length > 0) {
      const { data, error } = await supabase
        .from("test_answers")
        .select(
          `
          id,
          result_id,
          question_number,
          question_text,
          options,
          selected_answer,
          correct_answer,
          is_correct,
          diagram
        `,
        )
        .in("result_id", resultIds)
        .order("question_number", { ascending: true });

      if (error) throw error;

      answers = data || [];
    }

    let monitoringEvents = [];

    const { data: monitoringData, error: monitoringError } = await supabase
      .from("test_monitoring_events")
      .select(
        `
        id,
        result_id,
        student_id,
        event_type,
        at_seconds,
        created_at
      `,
      )
      .eq("student_id", String(id))
      .order("created_at", { ascending: false });

    if (monitoringError) {
      console.error("STUDENT MONITORING ERROR:", monitoringError);
    } else {
      monitoringEvents = monitoringData || [];
    }

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .select("*")
      .eq("student_id", String(id))
      .maybeSingle();

    if (sessionError) {
      console.error("STUDENT SESSION ERROR:", sessionError);
    }

    const detailedResults = (results || []).map((result) => ({
      ...result,
      subjects:
        subjects.find(
          (subject) => String(subject.id) === String(result.subject_id),
        ) || null,
      test_answers: answers.filter(
        (answer) => String(answer.result_id) === String(result.id),
      ),
      monitoring_events: monitoringEvents.filter(
        (event) => String(event.result_id) === String(result.id),
      ),
    }));

    let testStatus = "not_started";

    if (detailedResults.length > 0) {
      testStatus = "submitted";
    } else if (session) {
      const expiresAt = new Date(session.expires_at).getTime();

      testStatus =
        session.status === "expired" || Date.now() >= expiresAt
          ? "expired"
          : "in_progress";
    }

    return res.json({
      success: true,
      student: {
        ...student,
        test_results: detailedResults,
        monitoring_events: monitoringEvents,
        test_status: testStatus,
        test_session: session || null,
      },
    });
  } catch (error) {
    console.error("GET STUDENT DETAILS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "O'quvchi ma'lumotlarini olishda xatolik!",
    });
  }
};

// ==========================================
// O'QUVCHI PAROLINI YANGILASH
// ==========================================

const resetStudentPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "O'quvchi ID ko'rsatilmagan!",
      });
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword.length > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Yangi parol 8–72 ta belgidan iborat bo'lishi kerak!",
      });
    }

    // O'quvchini tekshirish
    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id, full_name")
      .eq("id", id)
      .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    // Yangi parolni xeshlash
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Bazada parol xeshini yangilash
    const { error: updateError } = await supabase
      .from("students")
      .update({
        password_hash: passwordHash,
      })
      .eq("id", id);

    if (updateError) throw updateError;

    return res.json({
      success: true,
      message: "O'quvchi paroli muvaffaqiyatli yangilandi!",
    });
  } catch (error) {
    console.error("RESET STUDENT PASSWORD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Parolni yangilashda server xatoligi!",
    });
  }
};

// ==========================================
// BARCHA MONITORING HODISALARI
// ==========================================

const getMonitoringEvents = async (req, res) => {
  try {
    const { data: events, error } = await supabase
      .from("test_monitoring_events")
      .select(
        `
        id,
        result_id,
        student_id,
        event_type,
        at_seconds,
        created_at
      `,
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw error;

    const studentIds = [
      ...new Set((events || []).map((event) => String(event.student_id))),
    ];

    let students = [];

    if (studentIds.length > 0) {
      const { data, error: studentsError } = await supabase
        .from("students")
        .select("id, full_name, grade")
        .in("id", studentIds);

      if (studentsError) throw studentsError;

      students = data || [];
    }

    const studentMap = new Map(
      students.map((student) => [String(student.id), student]),
    );

    const monitoringEvents = (events || []).map((event) => ({
      ...event,
      student: studentMap.get(String(event.student_id)) || null,
    }));

    return res.json({
      success: true,
      count: monitoringEvents.length,
      events: monitoringEvents,
    });
  } catch (error) {
    console.error("GET MONITORING EVENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Monitoring ma'lumotlarini olishda xatolik!",
    });
  }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  adminLogin,
  getStudents,
  getStudentDetails,
  getMonitoringEvents,
  resetStudentPassword,
};