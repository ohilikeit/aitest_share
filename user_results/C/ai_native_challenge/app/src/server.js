const express = require("express");
const ErrorHandler = require("./utils/errorHandler");
const app = express();
const port = process.env.PORT || 3000;

// 미들웨어 설정
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API 라우트
const routes = require("./routes");
app.use("/api", routes);

// 404 에러 처리
app.use(ErrorHandler.notFound);

// 전역 에러 처리
app.use(ErrorHandler.handle);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
