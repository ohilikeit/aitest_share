const ResponseFormatter = require("./ResponseFormatter");
const ApiError = require("./ApiError");

/**
 * 통합 에러 처리 미들웨어
 * Single Responsibility Principle: 에러 처리만 담당
 */
class ErrorHandler {
  /**
   * Express 에러 처리 미들웨어
   * @param {Error} err - 에러 객체
   * @param {Object} req - Express request 객체
   * @param {Object} res - Express response 객체
   * @param {Function} next - Express next 함수
   */
  static handle(err, req, res, next) {
    console.error("Error occurred:", {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      timestamp: new Date().toISOString(),
    });

    // ApiError 인스턴스인 경우
    if (err instanceof ApiError) {
      return ResponseFormatter.error(
        res,
        err.statusCode,
        err.message,
        err.code,
        { ...err.details, stack: err.stack }
      );
    }

    // Multer 에러 처리
    if (err.code === "LIMIT_FILE_SIZE") {
      return ResponseFormatter.error(
        res,
        413,
        "File too large",
        "FILE_TOO_LARGE",
        { maxSize: err.limit }
      );
    }

    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return ResponseFormatter.error(
        res,
        400,
        "Unexpected file field",
        "UNEXPECTED_FILE_FIELD",
        { field: err.field }
      );
    }

    // Validation 에러 처리
    if (err.name === "ValidationError") {
      return ResponseFormatter.error(
        res,
        400,
        "Validation failed",
        "VALIDATION_ERROR",
        { errors: err.errors || err.message }
      );
    }

    // JWT 에러 처리
    if (err.name === "JsonWebTokenError") {
      return ResponseFormatter.error(
        res,
        401,
        "Invalid token",
        "INVALID_TOKEN"
      );
    }

    if (err.name === "TokenExpiredError") {
      return ResponseFormatter.error(
        res,
        401,
        "Token expired",
        "TOKEN_EXPIRED"
      );
    }

    // 타임아웃 에러 처리
    if (err.name === "TimeoutError") {
      return ResponseFormatter.error(
        res,
        408,
        "Request timeout",
        "TIMEOUT_ERROR"
      );
    }

    // 네트워크 에러 처리
    if (err.name === "NetworkError") {
      return ResponseFormatter.error(
        res,
        503,
        "Service unavailable",
        "SERVICE_UNAVAILABLE"
      );
    }

    // 기본 에러 처리
    return ResponseFormatter.error(
      res,
      err.statusCode || 500,
      err.message || "Internal Server Error",
      "INTERNAL_ERROR",
      { stack: err.stack }
    );
  }

  /**
   * 404 Not Found 에러 처리 미들웨어
   */
  static notFound(req, res, next) {
    const error = ApiError.notFound(
      `Route ${req.method} ${req.originalUrl} not found`
    );
    return this.handle(error, req, res, next);
  }

  /**
   * 비동기 함수 에러 래퍼
   * @param {Function} fn - 비동기 함수
   * @returns {Function} 래핑된 함수
   */
  static asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }
}

module.exports = ErrorHandler;
