const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getStudents,
  getStudentDetails,
  getMonitoringEvents,
} = require("../controllers/adminController");

const adminAuth = require("../middleware/adminAuth");

// ADMIN LOGIN
router.post("/login", adminLogin);

// O'QUVCHILAR
router.get("/students", adminAuth, getStudents);
router.get("/students/:id", adminAuth, getStudentDetails);

// MONITORING
router.get("/monitoring", adminAuth, getMonitoringEvents);

module.exports = router;