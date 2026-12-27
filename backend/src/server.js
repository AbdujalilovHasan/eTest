
    const express = require("express");
    const cors = require("cors");
    require("dotenv").config();

    const studentRoutes = require("./routes/studentRoutes");
    const adminRoutes = require("./routes/adminRoutes");
    const resultRoutes = require("./routes/resultRoutes");

    const app = express();

    // Middleware
    app.use(cors());
    app.use(express.json());

    // Asosiy server tekshiruvi
    app.get("/", (req, res) => {
    res.status(200).json({
        message: "WINTER OLYMPIAD 2026 Backend ishlayapti!",
        status: "success"
    });
    });

    app.use("/api/students", studentRoutes);
    app.use("/api/admin", adminRoutes);
    app.use("/api/results", resultRoutes);

    // Server porti
    const PORT = process.env.PORT || 5000;

    // Serverni ishga tushirish
    const server = app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("WINTER OLYMPIAD 2026");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("Status: Ishlayapti");
    console.log("--------------------------------");
    });

    // Server xatolarini kuzatish
    server.on("error", (error) => {
    console.error("SERVER ERROR:", error);
    });

    // Server yopilishini kuzatish
    server.on("close", () => {
    console.log("SERVER CLOSED");
    });

    // Kutilmagan xatolarni kuzatish
    process.on("uncaughtException", (error) => {
    console.error("UNCAUGHT EXCEPTION:", error);
    });

    process.on("unhandledRejection", (reason) => {
    console.error("UNHANDLED REJECTION:", reason);
    });