import { useState } from "react";

import {
  BookOpen,
  GraduationCap,
  Pencil,
  Calculator,
  Atom,
  Lightbulb,
  Sparkles,
  ArrowRight,
  School,
  UserRound,
  User,
  Phone,
  ChevronDown,
  CheckCircle2,
  XCircle,
  X,
  LoaderCircle,
  ShieldCheck,
  LockKeyhole,
  CircleHelp,
  MessageCircle,
  KeyRound,
  Info,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

export default function Registration({ onRegister }) {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    grade: "",
    phone: "+998",
    password: "",
  });

  const [isLogin, setIsLogin] = useState(false);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [status, setStatus] = useState({
    type: "",
    message: "",
  });

  const grades = Array.from({ length: 11 }, (_, i) => i + 1);

  const inputStyle =
    "w-full rounded-xl border border-white/25 bg-white/[0.10] py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-white/65 outline-none backdrop-blur-md transition-all duration-300 hover:bg-white/[0.15] focus:border-white/70 focus:bg-white/[0.18] focus:ring-4 focus:ring-white/10";

  const iconStyle = "absolute left-4 top-1/2 -translate-y-1/2 text-white/65";

  const showStatus = (type, message) => {
    setStatus({ type, message });
  };

  // ==========================================
  // INPUT O'ZGARISHLARI
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      let digits = value.replace(/\D/g, "");

      if (digits.startsWith("998")) {
        digits = digits.slice(3);
      }

      digits = digits.slice(0, 9);

      let formatted = "+998";

      if (digits.length > 0) {
        formatted += " (" + digits.slice(0, 2);
      }

      if (digits.length >= 3) {
        formatted += ") " + digits.slice(2, 5);
      }

      if (digits.length >= 6) {
        formatted += " " + digits.slice(5, 7);
      }

      if (digits.length >= 8) {
        formatted += " " + digits.slice(7, 9);
      }

      setForm((prev) => ({
        ...prev,
        phone: formatted,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    setStatus({
      type: "",
      message: "",
    });
  };

  // ==========================================
  // LOGIN / REGISTER
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setStatus({
      type: "",
      message: "",
    });

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const phone = form.phone.replace(/\D/g, "");
    const password = form.password;
    const grade = Number(form.grade);

    if (!/^998\d{9}$/.test(phone)) {
      return showStatus("error", "Telefon raqamini to'liq kiriting.");
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    ) {
      return showStatus(
        "error",
        "Parol 8–72 ta belgidan iborat bo'lishi kerak.",
      );
    }

    if (!isLogin) {
      if (!firstName || !lastName || !form.grade) {
        return showStatus("error", "Barcha maydonlarni to'liq to'ldiring.");
      }

      const nameRegex = /^[a-zA-ZÀ-žА-Яа-яЁёЎўҚқҒғҲҳ'ʻʼ -]+$/;

      if (
        !nameRegex.test(firstName) ||
        !nameRegex.test(lastName) ||
        firstName.length < 2 ||
        lastName.length < 2
      ) {
        return showStatus("error", "Ism yoki familiya noto'g'ri kiritilgan.");
      }

      if (!Number.isInteger(grade) || grade < 1 || grade > 11) {
        return showStatus("error", "Sinfni to'g'ri tanlang.");
      }
    }

    if (!API_URL) {
      return showStatus(
        "error",
        "Backend manzili topilmadi. Vercel sozlamalarini tekshiring.",
      );
    }

    setLoading(true);

    try {
      const endpoint = isLogin ? "login" : "register";

      const requestBody = isLogin
        ? { phone, password }
        : {
            full_name: `${firstName} ${lastName}`,
            grade,
            phone,
            password,
          };

      const response = await fetch(
        `${API_URL.replace(/\/+$/, "")}/api/students/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        },
      );

      const data = await response.json().catch(() => null);

      if (
        !response.ok ||
        !data?.success ||
        !data?.student?.id ||
        !data?.token
      ) {
        throw new Error(
          data?.message || "Amalni bajarishda xatolik yuz berdi.",
        );
      }

      const studentData = {
        id: data.student.id,
        full_name: data.student.full_name,
        grade: String(data.student.grade),
        phone: data.student.phone,
        token: data.token,
      };

      showStatus(
        "success",
        isLogin
          ? "Tizimga muvaffaqiyatli kirdingiz!"
          : "Ro'yxatdan o'tish muvaffaqiyatli yakunlandi!",
      );

      if (typeof onRegister === "function") {
        onRegister(studentData);
      }
    } catch (error) {
      console.error("AUTH ERROR:", error);

      showStatus("error", error.message || "Server bilan bog'lanib bo'lmadi.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // OLIMPIADA GURUHI
  // ==========================================

  const selectedGroup = () => {
    const grade = Number(form.grade);

    if (grade >= 1 && grade <= 4) {
      return "1–4-sinflar guruhi";
    }

    if (grade >= 5 && grade <= 8) {
      return "5–8-sinflar guruhi";
    }

    if (grade >= 9 && grade <= 11) {
      return "9–11-sinflar guruhi";
    }

    return "";
  };

  // ==========================================
  // SINF TANLASH
  // ==========================================

  const selectGrade = (grade) => {
    setForm((prev) => ({
      ...prev,
      grade: String(grade),
    }));

    setGradeOpen(false);

    setStatus({
      type: "",
      message: "",
    });
  };

  // ==========================================
  // LOGIN / REGISTER REJIMINI ALMASHTIRISH
  // ==========================================

  const switchMode = () => {
    if (loading) return;

    setIsLogin((prev) => !prev);

    setForm({
      firstName: "",
      lastName: "",
      grade: "",
      phone: "+998",
      password: "",
    });

    setGradeOpen(false);
    setForgotPasswordOpen(false);

    setStatus({
      type: "",
      message: "",
    });
  };

  return (
    <main className="relative min-h-screen w-full bg-white">
      {/* STATUS MESSAGE */}

      {status.message && (
        <div
          role="alert"
          className={`fixed right-5 top-5 z-[10000] flex w-[calc(100%-40px)] max-w-sm items-start gap-3 rounded-2xl border p-4 shadow-2xl ${
            status.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle2 size={25} className="shrink-0 text-green-600" />
          ) : (
            <XCircle size={25} className="shrink-0 text-red-600" />
          )}

          <div className="flex-1">
            <h3 className="text-sm font-bold">
              {status.type === "success"
                ? "Muvaffaqiyatli!"
                : "Xatolik yuz berdi!"}
            </h3>

            <p className="mt-1 text-xs leading-5 opacity-80">
              {status.message}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setStatus({ type: "", message: "" })}
            className="rounded-lg p-1 hover:bg-black/5"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid min-h-screen w-full grid-cols-1 bg-white md:grid-cols-[0.85fr_1.15fr]">
        {/* LEFT: AUTHENTICATION */}

        <section className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#526bc3] via-[#5868bd] to-[#6975c9] px-7 py-8 sm:px-12 md:px-10 lg:px-16">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -bottom-32 -left-28 h-80 w-80 rounded-full border border-white/10" />

          {/* SCHOOL HEADER */}

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/15">
              <School size={23} className="text-white" />
            </div>

            <div>
              <h2 className="text-sm font-semibold leading-5 text-white sm:text-base">
                Sergeli tumani 55-umumiy
              </h2>

              <p className="text-sm text-white/80">o'rta ta'lim maktabi</p>
            </div>
          </div>

          {/* FORM CONTENT */}

          <div className="relative z-10 mx-auto my-auto w-full max-w-[390px] py-10">
            <div className="mb-8 text-center">
              <div className="mb-4 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[10px] font-semibold tracking-[2px] text-white/90">
                QISHKI OLIMPIADA
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {isLogin ? "Xush qaytdingiz!" : "Xush kelibsiz!"}
              </h1>

              <p className="mt-3 text-sm leading-6 text-white/75">
                {isLogin
                  ? "Shaxsiy kabinetingizga kirish uchun ma'lumotlaringizni kiriting."
                  : "Olimpiadada ishtirok etish uchun ro'yxatdan o'ting."}
              </p>
            </div>

            {/* AUTHENTICATION FORM */}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <>
                  {/* FIRST NAME */}

                  <div className="relative">
                    <UserRound size={18} className={iconStyle} />

                    <input
                      type="text"
                      name="firstName"
                      placeholder="Ismingizni yozing"
                      value={form.firstName}
                      onChange={handleChange}
                      className={inputStyle}
                      autoComplete="given-name"
                      maxLength={40}
                      required
                    />
                  </div>

                  {/* LAST NAME */}

                  <div className="relative">
                    <User size={18} className={iconStyle} />

                    <input
                      type="text"
                      name="lastName"
                      placeholder="Familiyangizni yozing"
                      value={form.lastName}
                      onChange={handleChange}
                      className={inputStyle}
                      autoComplete="family-name"
                      maxLength={40}
                      required
                    />
                  </div>

                  {/* GRADE SELECT */}

                  <button
                    type="button"
                    onClick={() => setGradeOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={gradeOpen}
                    className={`${inputStyle} flex items-center justify-between text-left`}
                  >
                    <span className="flex items-center gap-3">
                      <GraduationCap size={19} className="text-white/70" />

                      <span
                        className={form.grade ? "text-white" : "text-white/65"}
                      >
                        {form.grade
                          ? `${form.grade}-sinf`
                          : "Sinfingizni tanlang"}
                      </span>
                    </span>

                    <ChevronDown size={19} className="text-white/70" />
                  </button>

                  {/* SELECTED GROUP */}

                  {form.grade && (
                    <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5">
                      <CheckCircle2
                        size={16}
                        className="shrink-0 text-green-300"
                      />

                      <div>
                        <p className="text-[10px] text-white/60">
                          Sizning olimpiada guruhingiz
                        </p>

                        <p className="text-xs font-semibold text-white">
                          {selectedGroup()}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* PHONE */}

              <div className="relative">
                <Phone size={18} className={iconStyle} />

                <input
                  type="tel"
                  name="phone"
                  placeholder="+998 (90) 123 45 67"
                  value={form.phone}
                  onChange={handleChange}
                  className={inputStyle}
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength={19}
                  required
                />
              </div>

              {/* PASSWORD */}

              <div className="relative">
                <LockKeyhole size={18} className={iconStyle} />

                <input
                  type="password"
                  name="password"
                  placeholder="Parolingizni kiriting"
                  value={form.password}
                  onChange={handleChange}
                  className={inputStyle}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>

              {/* FORGOT PASSWORD */}

              {isLogin && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setForgotPasswordOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg py-1 text-xs font-semibold text-white/85 transition hover:text-white"
                  >
                    <CircleHelp size={15} />
                    Parolni unutdingizmi?
                  </button>
                </div>
              )}

              {!isLogin && (
                <p className="px-1 text-[11px] leading-5 text-white/65">
                  Parolingiz kamida 8 ta belgidan iborat bo'lishi kerak.
                </p>
              )}

              {/* SUBMIT */}

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-3 rounded-full bg-white py-3.5 text-sm font-semibold text-[#5868bd] shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Tekshirilmoqda...
                  </>
                ) : (
                  <>
                    {isLogin ? "Kirish" : "Ro'yxatdan o'tish"}

                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>

              {/* SWITCH MODE */}

              <button
                type="button"
                disabled={loading}
                onClick={switchMode}
                className="w-full rounded-xl py-3 text-xs font-medium text-white/80 transition hover:text-white disabled:opacity-50"
              >
                {isLogin
                  ? "Akkauntingiz yo'qmi? Ro'yxatdan o'ting"
                  : "Akkauntingiz bormi? Tizimga kiring"}
              </button>
            </form>
          </div>

          {/* ADMIN BUTTON + FOOTER */}

          <div className="relative z-10 mt-auto flex flex-col items-center gap-4 pt-5">
            <button
              type="button"
              onClick={() => {
                window.location.href = "/admin";
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <ShieldCheck size={16} />
              Admin Panel
            </button>

            <p className="text-center text-[10px] tracking-widest text-white/60">
              SERGELI 55-MAKTAB · 2026
            </p>
          </div>
        </section>

        {/* RIGHT: VISUAL */}

        <section className="relative hidden min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-10 py-12 md:flex">
          <div className="absolute right-0 top-0 h-80 w-80 rounded-full bg-blue-50/70 blur-3xl" />

          <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-indigo-50/70 blur-3xl" />

          <div className="relative z-10 w-full max-w-lg">
            <div className="mb-12 text-center">
              <span className="text-xs font-bold tracking-[3px] text-[#6478c7]">
                BILIM — KELAJAK POYDEVORI
              </span>

              <h2 className="mt-4 text-3xl font-bold leading-snug text-slate-800 lg:text-4xl">
                Bilimingizni
                <span className="block text-[#6074c6]">sinab ko'ring!</span>
              </h2>

              <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-slate-500">
                O'z bilimingizni namoyon eting, yangi marralar sari dadil qadam
                tashlang.
              </p>
            </div>

            <div className="relative mx-auto h-[330px] max-w-[440px]">
              <div className="absolute left-0 top-5 flex h-28 w-[75%] items-center justify-center rounded-2xl bg-[#6077d0] shadow-lg shadow-blue-200">
                <BookOpen size={48} className="text-white/90" />
              </div>

              <div className="absolute right-0 top-24 flex h-28 w-[75%] items-center justify-center rounded-2xl bg-[#8292e0] shadow-lg shadow-indigo-100">
                <GraduationCap size={52} className="text-white" />
              </div>

              <div className="absolute bottom-0 left-0 flex h-28 w-[75%] items-center justify-center rounded-2xl bg-[#536dc3] shadow-lg shadow-blue-200">
                <Lightbulb size={48} className="text-white" />
              </div>

              <div className="absolute left-5 top-0 flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-lg">
                <Pencil size={22} className="text-[#6074c6]" />
              </div>

              <div className="absolute right-2 top-5 flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-lg">
                <Atom size={24} className="text-[#6074c6]" />
              </div>

              <div className="absolute bottom-5 right-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-lg">
                <Calculator size={25} className="text-[#6074c6]" />
              </div>

              <div className="absolute bottom-16 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-white shadow-lg">
                <Sparkles size={22} className="text-[#6074c6]" />
              </div>
            </div>

            <div className="mt-8 flex items-center justify-center gap-3">
              <div className="h-1 w-8 rounded-full bg-[#6074c6]" />
              <div className="h-1 w-2 rounded-full bg-slate-200" />
              <div className="h-1 w-2 rounded-full bg-slate-200" />
            </div>
          </div>

          <div className="absolute bottom-7 text-xs text-slate-400">
            Sergeli tumani 55-umumiy o'rta ta'lim maktabi
          </div>
        </section>
      </div>

      {/* =====================================
          GRADE MODAL
      ===================================== */}

      {gradeOpen && !isLogin && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setGradeOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="grade-title"
            className="w-full max-w-[350px] rounded-3xl border border-white/20 bg-gradient-to-br from-[#526bc3] to-[#465ba9] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 id="grade-title" className="text-lg font-bold text-white">
                  Sinfni tanlang
                </h3>

                <p className="mt-1 text-xs text-white/65">
                  O'zingiz o'qiydigan sinfni belgilang
                </p>
              </div>

              <button
                type="button"
                onClick={() => setGradeOpen(false)}
                aria-label="Yopish"
                className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
              >
                <X size={19} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {grades.map((grade) => {
                const selected = form.grade === String(grade);

                return (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => selectGrade(grade)}
                    aria-pressed={selected}
                    className={`relative flex h-14 items-center justify-center rounded-xl border text-sm font-bold transition-all ${
                      selected
                        ? "border-white bg-white text-[#5266b5] shadow-lg"
                        : "border-white/20 bg-white/10 text-white hover:border-white/50 hover:bg-white/20 active:scale-95"
                    }`}
                  >
                    {grade}-sinf
                    {selected && (
                      <CheckCircle2
                        size={15}
                        className="absolute right-1 top-1"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-5 text-center text-xs text-white/60">
              {form.grade
                ? `Tanlangan sinf: ${form.grade}-sinf`
                : "Kerakli sinfni tanlang"}
            </p>
          </div>
        </div>
      )}

      {/* =====================================
          FORGOT PASSWORD MODAL
      ===================================== */}

      {forgotPasswordOpen && (
        <div
          className="fixed inset-0 z-[10001] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
          onClick={() => setForgotPasswordOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-password-title"
            className="relative w-full max-w-[410px] overflow-hidden rounded-3xl border border-white/70 bg-white p-6 shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-blue-100/70 blur-3xl" />

            <div className="relative">
              <div className="mb-5 flex items-start justify-between">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#526bc3]">
                  <KeyRound size={27} />
                </div>

                <button
                  type="button"
                  onClick={() => setForgotPasswordOpen(false)}
                  aria-label="Yopish"
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={20} />
                </button>
              </div>

              <h3
                id="forgot-password-title"
                className="text-xl font-bold tracking-tight text-slate-900"
              >
                Parolni unutdingizmi?
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Xavotir olmang. Hisobingizga qayta kirish uchun olimpiada
                administratoriga murojaat qiling.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#526bc3] shadow-sm">
                    <MessageCircle size={18} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Adminga murojaat qiling
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Maktab ma'muriyati yoki olimpiada uchun mas'ul
                      administratorga murojaat qiling.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm">
                    <Info size={18} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Kerakli ma'lumotlar
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Ism-familiyangiz, sinfingiz va ro'yxatdan o'tgan telefon
                      raqamingizni ayting.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="text-xs leading-5 text-amber-800">
                  <strong>Muhim:</strong> Eski parolingizni hech kim ko'ra
                  olmaydi. Administrator shaxsingizni tekshirgach, siz uchun
                  yangi parol o'rnatadi. Parolingizni boshqa odamlarga
                  yubormang.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setForgotPasswordOpen(false)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#526bc3] to-[#6975c9] py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-200/60 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                Tushunarli
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}