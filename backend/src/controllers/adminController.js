
const supabase = require("../config/supabase");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// ==========================================
// ADMIN LOGIN
// ==========================================

const adminLogin = (req, res) => {
  try {
    const { password } = req.body;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!password || !adminPassword) {
      return res.status(400).json({
        success: false,
        message: "Parol kiritilmagan yoki admin sozlamasi mavjud emas!",
      });
    }

    const inputBuffer = Buffer.from(String(password));
    const adminBuffer = Buffer.from(String(adminPassword));

    const isValid =
      inputBuffer.length === adminBuffer.length &&
      crypto.timingSafeEqual(inputBuffer, adminBuffer);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Admin paroli noto'g'ri!",
      });
    }

    const token = jwt.sign(
      { role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("ADMIN LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Tizimga kirishda xatolik!",
    });
  }
};

// ==========================================
// BARCHA O'QUVCHILAR
// ==========================================

const getStudents = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("students")
      .select(`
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
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("GET STUDENTS ERROR:", error);
      throw error;
    }

    return res.json({
      success: true,
      count: data.length,
      students: data,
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

    // 1. O'quvchining shaxsiy ma'lumotlari
    const { data: student, error: studentError } = await supabase
      .from("students")
      .select(`
        id,
        full_name,
        grade,
        phone,
        created_at
      `)
      .eq("id", id)
      .maybeSingle();

    if (studentError) {
      console.error("STUDENT QUERY ERROR:", studentError);
      throw studentError;
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    // 2. O'quvchining test natijalari
    const { data: results, error: resultsError } = await supabase
      .from("test_results")
      .select(`
        id,
        student_id,
        subject_id,
        total_questions,
        correct_answers,
        wrong_answers,
        unanswered,
        duration_seconds,
        created_at
      `)
      .eq("student_id", id)
      .order("created_at", { ascending: false });

    if (resultsError) {
      console.error("TEST RESULTS QUERY ERROR:", resultsError);
      throw resultsError;
    }

    // 3. Fan nomlarini olish
    const subjectIds = [
      ...new Set((results || []).map((result) => result.subject_id)),
    ];

    let subjects = [];

    if (subjectIds.length > 0) {
      const { data, error } = await supabase
        .from("subjects")
        .select("id, name")
        .in("id", subjectIds);

      if (error) {
        console.error("SUBJECTS QUERY ERROR:", error);
        throw error;
      }

      subjects = data || [];
    }

    // 4. Har bir natijaga tegishli javoblarni olish
    const resultIds = (results || []).map((result) => result.id);

    let answers = [];

    if (resultIds.length > 0) {
      const { data, error } = await supabase
        .from("test_answers")
        .select(`
          id,
          result_id,
          question_number,
          question_text,
          options,
          selected_answer,
          correct_answer,
          is_correct,
          diagram
        `)
        .in("result_id", resultIds)
        .order("question_number", { ascending: true });

      if (error) {
        console.error("TEST ANSWERS QUERY ERROR:", error);
        throw error;
      }

      answers = data || [];
    }

    // 5. O'quvchining monitoring hodisalarini olish
    const { data: monitoringEvents, error: monitoringError } =
      await supabase
        .from("test_monitoring_events")
        .select(`
          id,
          result_id,
          student_id,
          event_type,
          at_seconds,
          created_at
        `)
        .eq("student_id", String(id))
        .order("created_at", { ascending: false });

    if (monitoringError) {
      console.error("STUDENT MONITORING ERROR:", monitoringError);
      throw monitoringError;
    }

    // 6. Ma'lumotlarni birlashtirish
    const detailedResults = (results || []).map((result) => ({
      ...result,

      subjects:
        subjects.find(
          (subject) => subject.id === result.subject_id
        ) || null,

      test_answers: answers.filter(
        (answer) => answer.result_id === result.id
      ),

      monitoring_events: (monitoringEvents || []).filter(
        (event) => String(event.result_id) === String(result.id)
      ),
    }));

    return res.json({
      success: true,

      student: {
        ...student,
        test_results: detailedResults,
        monitoring_events: monitoringEvents || [],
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
// BARCHA MONITORING HODISALARI
// ==========================================

const getMonitoringEvents = async (req, res) => {
  try {
    // Oxirgi 500 ta monitoring hodisasi
    const { data: events, error } = await supabase
      .from("test_monitoring_events")
      .select(`
        id,
        result_id,
        student_id,
        event_type,
        at_seconds,
        created_at
      `)
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      console.error("GET MONITORING EVENTS ERROR:", error);
      throw error;
    }

    // Takrorlanmaydigan o'quvchi ID'lari
    const studentIds = [
      ...new Set(
        (events || []).map((event) => String(event.student_id))
      ),
    ];

    let students = [];

    if (studentIds.length > 0) {
      const { data, error: studentsError } = await supabase
        .from("students")
        .select("id, full_name, grade")
        .in("id", studentIds);

      if (studentsError) {
        console.error("MONITORING STUDENTS ERROR:", studentsError);
        throw studentsError;
      }

      students = data || [];
    }

    // O'quvchi ma'lumotlarini monitoring hodisalariga biriktirish
    const studentMap = new Map(
      students.map((student) => [
        String(student.id),
        student,
      ])
    );

    const monitoringEvents = (events || []).map((event) => ({
      ...event,
      student:
        studentMap.get(String(event.student_id)) || null,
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
};