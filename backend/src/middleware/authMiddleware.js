const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Tizimga kirish talab qilinadi!",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET sozlanmagan!");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.studentId) {
      return res.status(401).json({
        success: false,
        message: "Token ma'lumotlari noto'g'ri!",
      });
    }

    req.studentId = String(decoded.studentId);

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Sessiya yaroqsiz yoki muddati tugagan. Qayta kiring!",
    });
  }
};

module.exports = authMiddleware;