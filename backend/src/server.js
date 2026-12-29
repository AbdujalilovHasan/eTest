const express = require("express");
const cors = require("cors");
require("dotenv").config();

const studentRoutes = require("./routes/studentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const resultRoutes = require("./routes/resultRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => {
  res.status(200).json({
    message: "WINTER OLYMPIAD 2026 Backend ishlayapti!",
    status: "success",
  });
});

app.use("/api/students", studentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/results", resultRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API manzili topilmadi!",
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log("--------------------------------");
  console.log("WINTER OLYMPIAD 2026");
  console.log(`Server port: ${PORT}`);
  console.log("Status: Ishlayapti");
  console.log("--------------------------------");
});

server.on("error", (error) => {
  console.error("SERVER ERROR:", error);
});

process.on("uncaughtException", (error) => {
  console.error("UNCAUGHT EXCEPTION:", error);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED REJECTION:", reason);
});