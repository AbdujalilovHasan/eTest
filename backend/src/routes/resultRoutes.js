const express = require("express");
const router = express.Router();

const { startTest, submitTest } = require("../controllers/resultController");

router.post("/start", startTest);
router.post("/submit", submitTest);

module.exports = router;