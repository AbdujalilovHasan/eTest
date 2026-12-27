
const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getStudents,
  getStudentDetails
} = require("../controllers/adminController");

const adminAuth = require("../middleware/adminAuth");

// Admin login
router.post("/login", adminLogin);

// Himoyalangan admin API'lari
router.get("/students", adminAuth, getStudents);

router.get("/students/:id", adminAuth, getStudentDetails);

module.exports = router;