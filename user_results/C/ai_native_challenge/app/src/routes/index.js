const express = require("express");
const router = express.Router();

const uploadRoutes = require("./uploads");

// 라우트 등록
router.use("/uploads", uploadRoutes);

// API 상태 확인 엔드포인트
router.get("/health", (req, res) => {
  const ResponseFormatter = require("../utils/ResponseFormatter");
  return ResponseFormatter.success(res, 200, "API is healthy", {
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

module.exports = router;
