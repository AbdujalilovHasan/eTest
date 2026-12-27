const supabase = require("../config/supabase");

const registerStudent = async (req, res) => {
  try {
    const { full_name, grade, phone } = req.body;

    if (!full_name || !grade || !phone) {
      return res.status(400).json({
        success: false,
        message: "Barcha maydonlarni to'ldiring!",
      });
    }

    if (
      typeof full_name !== "string" ||
      full_name.trim().length < 2 ||
      full_name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Ism va familiya noto'g'ri!",
      });
    }

    const selectedGrade = Number(grade);

    if (
      !Number.isInteger(selectedGrade) ||
      selectedGrade < 1 ||
      selectedGrade > 11
    ) {
      return res.status(400).json({
        success: false,
        message: "Sinf 1 dan 11 gacha bo'lishi kerak!",
      });
    }

    const normalizedPhone = String(phone).replace(/\s/g, "");

    if (!/^\+?998\d{9}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Telefon raqami noto'g'ri!",
      });
    }

    const studentData = {
      full_name: full_name.trim(),
      grade: selectedGrade,
      phone: normalizedPhone,
    };

    // O'quvchini bazaga yozish va ID sini olish
    const { data, error } = await supabase
      .from("students")
      .insert(studentData)
      .select("id, full_name, grade, phone, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "Bu telefon raqami bilan avval ro'yxatdan o'tilgan!",
        });
      }

      console.error("SUPABASE ERROR:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });

      return res.status(500).json({
        success: false,
        message: "Ma'lumot bazaga yozilmadi!",
      });
    }

    return res.status(201).json({
      success: true,
      message: "O'quvchi muvaffaqiyatli ro'yxatdan o'tdi!",
      student: data,
    });
  } catch (error) {
    console.error("REGISTRATION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Serverda xatolik yuz berdi!",
    });
  }
};

module.exports = { registerStudent };