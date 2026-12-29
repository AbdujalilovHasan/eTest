const express = require("express");
const router = express.Router();

const {
  registerStudent,
  loginStudent,
  getMyProfile,
} = require("../controllers/studentController");

const authMiddleware = require("../middleware/authMiddleware");

// Ro'yxatdan o'tish
router.post("/register", registerStudent);

// Tizimga kirish
router.post("/login", loginStudent);

// Shaxsiy profil
router.get("/me", authMiddleware, getMyProfile);

module.exports = router;