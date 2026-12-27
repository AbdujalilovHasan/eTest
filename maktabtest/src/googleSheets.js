
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxY3hrFwWIIcPVqk4xyuVKFRu2vkvMT_aVLnP2mlHlAvro2sKfQp7kS0ZxeGYw814xd0w/exec";

export async function sendResult(student, correctAnswers, duration) {
  const data = {
    firstName: student.firstName,
    lastName: student.lastName,
    grade: student.grade,
    phone: student.phone,
    result: `${correctAnswers}/20`,
    duration,
  };

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(data),
    });

    return {
      success: true,
      confirmed: false,
      message: "So'rov yuborildi. Saqlanganini hali tasdiqlab bo'lmaydi."
    };

  } catch (error) {
    console.error("Natijani yuborishda xatolik:", error);

    return {
      success: false,
      confirmed: false,
      message: error.message,
    };
  }
}