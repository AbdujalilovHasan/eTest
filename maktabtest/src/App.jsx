import { useState } from "react";

import Registration from "./pages/Registration";
import Dashboard from "./pages/Dashboard";

import PrimaryTest from "./pages/PrimaryTest";
import MiddleTest from "./pages/MiddleTest";
import SeniorTest from "./pages/SeniorTest";

import AdminPanel from "./pages/AdminPanel";

const STORAGE_KEY = "winter_olympiad_student";

function getSavedStudent() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return null;

    const student = JSON.parse(saved);

    if (!student || !student.id || !student.token || !student.grade) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return student;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function App() {
  const [student, setStudent] = useState(getSavedStudent);
  const [currentPage, setCurrentPage] = useState("dashboard");

  // ADMIN PANEL
  if (window.location.pathname === "/admin") {
    return <AdminPanel />;
  }

  // RO'YXATDAN O'TISH VA LOGIN
  const handleRegister = (studentData) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(studentData));

    setStudent(studentData);
    setCurrentPage("dashboard");
  };

  // CHIQISH
  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);

    setStudent(null);
    setCurrentPage("dashboard");
  };

  // LOGIN TEKSHIRISH
  if (!student || !student.id || !student.token) {
    return <Registration onRegister={handleRegister} />;
  }

  const grade = Number(student.grade);

  // TESTNI TANLASH
  const renderTest = () => {
    if (grade >= 1 && grade <= 4) {
      return <PrimaryTest student={student} />;
    }

    if (grade >= 5 && grade <= 8) {
      return <MiddleTest student={student} />;
    }

    if (grade >= 9 && grade <= 11) {
      return <SeniorTest student={student} />;
    }

    return null;
  };

  // SHAXSIY KABINET
  if (currentPage === "dashboard") {
    return (
      <Dashboard
        student={student}
        onLogout={handleLogout}
        onStartTest={() => setCurrentPage("test")}
      />
    );
  }

  // TEST SAHIFASI
  if (currentPage === "test") {
    return renderTest();
  }

  return null;
}

export default App;