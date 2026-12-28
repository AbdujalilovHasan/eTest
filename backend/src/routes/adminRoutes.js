
const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getStudents,
  getStudentDetails,
  getMonitoringEvents,
} = require("../controllers/adminController");

const adminAuth = require("../middleware/adminAuth");

// Admin login
router.post("/login", adminLogin);

// Himoyalangan admin API'lari
router.get("/students", adminAuth, getStudents);

router.get("/students/:id", adminAuth, getStudentDetails);

// Test monitoring hodisalari
router.get("/monitoring", adminAuth, getMonitoringEvents);

module.exports = router;