const express = require("express");
const router = express.Router();

const {
  startTest,
  submitTest,
  getMyResult,
} = require("../controllers/resultController");

const authMiddleware = require("../middleware/authMiddleware");

// Testni boshlash yoki davom ettirish
router.post("/start", authMiddleware, startTest);

// Test javoblarini yuborish
router.post("/submit", authMiddleware, submitTest);

// O'quvchining shaxsiy natijasi va test holati
router.get("/my-result", authMiddleware, getMyResult);

module.exports = router;