
async function testAdmin() {
  try {
    // 1. Admin login
    const loginResponse = await fetch(
      "http://localhost:5000/api/admin/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          password: "552026"
        })
      }
    );

    const loginData = await loginResponse.json();

    console.log("LOGIN:", loginData.success);

    if (!loginData.success) {
      console.log(loginData);
      return;
    }

    // 2. Token bilan o'quvchilarni olish
    const studentsResponse = await fetch(
      "http://localhost:5000/api/admin/students",
      {
        headers: {
          Authorization: `Bearer ${loginData.token}`
        }
      }
    );

    const studentsData = await studentsResponse.json();

    console.log("STATUS:", studentsResponse.status);
    console.log("O'QUVCHILAR:", studentsData);

  } catch (error) {
    console.error("XATOLIK:", error.message);
  }
}

testAdmin();