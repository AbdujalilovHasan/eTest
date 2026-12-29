const supabase = require("../config/supabase");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const normalizePhone = (phone) => {
  return String(phone || "").replace(/[^\d+]/g, "");
};

const createToken = (studentId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET sozlanmagan!");
  }

  return jwt.sign({ studentId: String(studentId) }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// ==========================================
// RO'YXATDAN O'TISH
// ==========================================

const registerStudent = async (req, res) => {
  try {
    const { full_name, grade, phone, password } = req.body;

    if (!full_name || !grade || !phone || !password) {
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

    const normalizedPhone = normalizePhone(phone);

    if (!/^\+?998\d{9}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Telefon raqami noto'g'ri!",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Parol 8–72 ta belgidan iborat bo'lishi kerak!",
      });
    }

    // Telefon raqami avval ishlatilganmi?
    const { data: existingStudent, error: checkError } = await supabase
      .from("students")
      .select("id")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (checkError) throw checkError;

    if (existingStudent) {
      return res.status(409).json({
        success: false,
        message: "Bu telefon raqami bilan avval ro'yxatdan o'tilgan!",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const { data: student, error } = await supabase
      .from("students")
      .insert({
        full_name: full_name.trim(),
        grade: selectedGrade,
        phone: normalizedPhone,
        password_hash: passwordHash,
      })
      .select("id, full_name, grade, phone, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "Bu telefon raqami bilan avval ro'yxatdan o'tilgan!",
        });
      }

      throw error;
    }

    const token = createToken(student.id);

    return res.status(201).json({
      success: true,
      message: "Ro'yxatdan o'tish muvaffaqiyatli yakunlandi!",
      token,
      student,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Ro'yxatdan o'tishda server xatoligi!",
    });
  }
};

// ==========================================
// TIZIMGA KIRISH
// ==========================================

const loginStudent = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Telefon raqami va parolni kiriting!",
      });
    }

    const normalizedPhone = normalizePhone(phone);

    if (!/^\+?998\d{9}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Telefon raqami noto'g'ri!",
      });
    }

    const { data: student, error } = await supabase
      .from("students")
      .select("id, full_name, grade, phone, password_hash, created_at")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (error) throw error;

    if (!student || !student.password_hash) {
      return res.status(401).json({
        success: false,
        message:
          "Telefon raqami yoki parol noto'g'ri. Eski akkaunt bo'lsa, uni faollashtirish kerak.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      student.password_hash,
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Telefon raqami yoki parol noto'g'ri!",
      });
    }

    const token = createToken(student.id);

    const safeStudent = {
      id: student.id,
      full_name: student.full_name,
      grade: student.grade,
      phone: student.phone,
      created_at: student.created_at,
    };

    return res.json({
      success: true,
      message: "Tizimga muvaffaqiyatli kirdingiz!",
      token,
      student: safeStudent,
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Tizimga kirishda server xatoligi!",
    });
  }
};

// ==========================================
// JORIY O'QUVCHI MA'LUMOTLARI
// ==========================================

const getMyProfile = async (req, res) => {
  try {
    const { data: student, error } = await supabase
      .from("students")
      .select("id, full_name, grade, phone, created_at")
      .eq("id", req.studentId)
      .maybeSingle();

    if (error) throw error;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "O'quvchi topilmadi!",
      });
    }

    return res.json({
      success: true,
      student,
    });
  } catch (error) {
    console.error("GET PROFILE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Profilni yuklashda xatolik!",
    });
  }
};

module.exports = {
  registerStudent,
  loginStudent,
  getMyProfile,
};