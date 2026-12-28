import { useState } from "react";

import Registration from "./pages/Registration";
import PrimaryTest from "./pages/PrimaryTest";
import MiddleTest from "./pages/MiddleTest";
import SeniorTest from "./pages/SeniorTest";
import AdminPanel from "./pages/AdminPanel";

const STORAGE_KEY = "winter_olympiad_student";

function App() {
  const [student, setStudent] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  });

  if (window.location.pathname === "/admin") {
    return <AdminPanel />;
  }

  const handleRegister = (studentData) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(studentData));

    setStudent(studentData);
  };

  if (!student || !student.id) {
    return <Registration onRegister={handleRegister} />;
  }

  const grade = Number(student.grade);

  if (grade >= 1 && grade <= 4) {
    return <PrimaryTest student={student} />;
  }

  if (grade >= 5 && grade <= 8) {
    return <MiddleTest student={student} />;
  }

  if (grade >= 9 && grade <= 11) {
    return <SeniorTest student={student} />;
  }

  return <Registration onRegister={handleRegister} />;
}

export default App;
