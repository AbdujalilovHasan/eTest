const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getStudents,
  getStudentDetails,
  getMonitoringEvents,
} = require("../controllers/adminController");

const adminAuth = require("../middleware/adminAuth");

router.post("/login", adminLogin);

router.get("/students", adminAuth, getStudents);
router.get("/students/:id", adminAuth, getStudentDetails);

router.get("/monitoring", adminAuth, getMonitoringEvents);

module.exports = router;