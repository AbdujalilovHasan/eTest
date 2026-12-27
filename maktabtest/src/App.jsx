
import { useState } from "react";

import Registration from "./pages/Registration";
import PrimaryTest from "./pages/PrimaryTest";
import MiddleTest from "./pages/MiddleTest";
import SeniorTest from "./pages/SeniorTest";
import AdminPanel from "./pages/AdminPanel";

function App() {
  const [student, setStudent] = useState(null);

  // ADMIN PANEL
  const isAdminPage = window.location.pathname === "/admin";

  if (isAdminPage) {
    return <AdminPanel />;
  }

  // RO'YXATDAN O'TISH
  const handleRegister = (studentData) => {
    setStudent(studentData);
  };

  // RO'YXATDAN O'TMAGAN O'QUVCHI
  if (!student) {
    return <Registration onRegister={handleRegister} />;
  }

  const grade = Number(student.grade);

  // 1–4-SINFLAR
  if (grade >= 1 && grade <= 4) {
    return <PrimaryTest student={student} />;
  }

  // 5–8-SINFLAR
  if (grade >= 5 && grade <= 8) {
    return <MiddleTest student={student} />;
  }

  // 9–11-SINFLAR
  if (grade >= 9 && grade <= 11) {
    return <SeniorTest student={student} />;
  }

  // NOTO'G'RI MA'LUMOT
  return <Registration onRegister={handleRegister} />;
}

export default App;