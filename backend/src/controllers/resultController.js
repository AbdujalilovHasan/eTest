
const supabase = require("../config/supabase");
const answerKeys = require("../data/answerKeys");

const submitTest = async (req, res) => {
  try {
    const {
      student_id,
      answers,
      questions,
      duration_seconds
    } = req.body;

    // 1. Ma'lumotlarni tekshirish
    if (
      !student_id ||
      !Array.isArray(answers) ||
      !Array.isArray(questions)
    ) {
      return res.status(400).json({
        success: false,
        message: "Test ma'lumotlari noto'g'ri!"
      });
    }

    if (answers.length !== 20 || questions.length !== 20) {
      return res.status(400).json({
        success: false,
        message: "Test 20 ta savoldan iborat bo'lishi kerak!"
      });
    }

    if (
      !Number.isInteger(duration_seconds) ||
      duration_seconds < 0 ||
      duration_seconds > 1800
    ) {
      return res.status(400).json({
        success: false,
        message: "Test vaqti noto'g'ri!"
      });
    }

    // 2. O'quvchini bazadan olish
    const {
      data: student,
      error: studentError
    } = await supabase
      .from("students")
      .select("id, grade")
      .eq("id", student_id)
      .maybeSingle();

    if (studentError) {
      console.error("STUDENT FETCH ERROR:", studentError);

      return res.status(500).json({
        success: false,
        message: "O'quvchi ma'lumotlarini olishda xatolik!"
      });
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!"
      });
    }

    // 3. Sinfga mos javoblar kalitini tanlash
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
        message: "O'quvchining sinfi noto'g'ri!"
      });
    }

    const correctKey = answerKeys[group];

    if (!Array.isArray(correctKey) || correctKey.length !== 20) {
      console.error("ANSWER KEY ERROR:", group);

      return res.status(500).json({
        success: false,
        message: "Test javoblari kalitida xatolik!"
      });
    }

    // 4. Javoblarni tekshirish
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
          message: `${i + 1}-savol ma'lumotlari noto'g'ri!`
        });
      }

      if (
        selected !== null &&
        (!Number.isInteger(selected) ||
          selected < 0 ||
          selected > 3)
      ) {
        return res.status(400).json({
          success: false,
          message: `${i + 1}-savol javobi noto'g'ri!`
        });
      }

      const correct = correctKey[i];
      const isCorrect = selected === correct;

      checkedAnswers.push({
        question_number: i + 1,
        question_text: question.question,
        options: question.options,
        selected_answer: selected,
        correct_answer: correct,
        is_correct: isCorrect,
        diagram: question.diagram || null
      });
    }

    // 5. Natijalarni hisoblash
    const correctCount = checkedAnswers.filter(
      (item) => item.is_correct
    ).length;

    const unansweredCount = checkedAnswers.filter(
      (item) => item.selected_answer === null
    ).length;

    const wrongCount = 20 - correctCount - unansweredCount;

    // 6. Matematika fanini olish
    const {
      data: subject,
      error: subjectError
    } = await supabase
      .from("subjects")
      .select("id")
      .eq("slug", "mathematics")
      .maybeSingle();

    if (subjectError) {
      console.error("SUBJECT FETCH ERROR:", subjectError);

      return res.status(500).json({
        success: false,
        message: "Fan ma'lumotlarini olishda xatolik!"
      });
    }

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Matematika fani topilmadi!"
      });
    }

    // 7. Natijani bazaga saqlash
    const {
      data: result,
      error: resultError
    } = await supabase
      .from("test_results")
      .insert({
        student_id: student_id,
        subject_id: subject.id,
        total_questions: 20,
        correct_answers: correctCount,
        wrong_answers: wrongCount,
        unanswered: unansweredCount,
        duration_seconds: duration_seconds
      })
      .select("id")
      .single();

    if (resultError) {
      console.error("RESULT INSERT ERROR:", resultError);

      if (resultError.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "Siz bu testni avval topshirgansiz!"
        });
      }

      return res.status(500).json({
        success: false,
        message: "Test natijasini saqlashda xatolik!"
      });
    }

    // 8. Savollar va javoblarni saqlash
    const answerRecords = checkedAnswers.map((item) => ({
      result_id: result.id,
      ...item
    }));

    const {
      error: answersError
    } = await supabase
      .from("test_answers")
      .insert(answerRecords);

    if (answersError) {
      console.error("ANSWERS INSERT ERROR:", answersError);

      // Javoblar saqlanmasa, natijani ham o'chirishga uriniladi
      const { error: deleteError } = await supabase
        .from("test_results")
        .delete()
        .eq("id", result.id);

      if (deleteError) {
        console.error("RESULT ROLLBACK ERROR:", deleteError);
      }

      return res.status(500).json({
        success: false,
        message: "Savol javoblarini saqlashda xatolik!"
      });
    }

    // 9. Muvaffaqiyatli javob
    return res.status(201).json({
      success: true,
      message: "Test muvaffaqiyatli yakunlandi!",
      result: {
        id: result.id,
        total_questions: 20,
        correct_answers: correctCount,
        wrong_answers: wrongCount,
        unanswered: unansweredCount,
        duration_seconds: duration_seconds
      }
    });

  } catch (error) {
    console.error("SUBMIT TEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Serverda kutilmagan xatolik yuz berdi!"
    });
  }
};

module.exports = { submitTest };
