
const express = require("express");
const router = express.Router();

const {
  submitTest
} = require("../controllers/resultController");

router.post("/submit", submitTest);

module.exports = router;
