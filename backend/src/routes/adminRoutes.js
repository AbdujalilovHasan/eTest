const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getStudents,
  getStudentDetails,
  getMonitoringEvents,
  resetStudentPassword,
} = require("../controllers/adminController");

const adminAuth = require("../middleware/adminAuth");

// Admin tizimiga kirish
router.post("/login", adminLogin);

// O'quvchilar
router.get("/students", adminAuth, getStudents);
router.get("/students/:id", adminAuth, getStudentDetails);

// O'quvchi parolini yangilash
router.patch("/students/:id/password", adminAuth, resetStudentPassword);

// Monitoring
router.get("/monitoring", adminAuth, getMonitoringEvents);

module.exports = router;