/**
 * 커스텀 API 에러 클래스
 * Open/Closed Principle: 새로운 에러 타입을 확장 가능
 */
class ApiError extends Error {
  constructor(statusCode, message, code = null, details = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();

    // 스택 트레이스 유지
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * 400 Bad Request 에러
   */
  static badRequest(message = "Bad Request", details = null) {
    return new ApiError(400, message, "BAD_REQUEST", details);
  }

  /**
   * 401 Unauthorized 에러
   */
  static unauthorized(message = "Unauthorized", details = null) {
    return new ApiError(401, message, "UNAUTHORIZED", details);
  }

  /**
   * 403 Forbidden 에러
   */
  static forbidden(message = "Forbidden", details = null) {
    return new ApiError(403, message, "FORBIDDEN", details);
  }

  /**
   * 404 Not Found 에러
   */
  static notFound(message = "Not Found", details = null) {
    return new ApiError(404, message, "NOT_FOUND", details);
  }

  /**
   * 409 Conflict 에러
   */
  static conflict(message = "Conflict", details = null) {
    return new ApiError(409, message, "CONFLICT", details);
  }

  /**
   * 422 Unprocessable Entity 에러
   */
  static unprocessableEntity(message = "Unprocessable Entity", details = null) {
    return new ApiError(422, message, "UNPROCESSABLE_ENTITY", details);
  }

  /**
   * 500 Internal Server Error
   */
  static internal(message = "Internal Server Error", details = null) {
    return new ApiError(500, message, "INTERNAL_ERROR", details);
  }

  /**
   * 파일 관련 에러들
   */
  static fileNotFound(filename) {
    return new ApiError(404, `File not found: ${filename}`, "FILE_NOT_FOUND", {
      filename,
    });
  }

  static invalidFileType(filename, allowedTypes) {
    return new ApiError(
      400,
      `Invalid file type: ${filename}`,
      "INVALID_FILE_TYPE",
      {
        filename,
        allowedTypes,
      }
    );
  }

  static fileTooLarge(filename, maxSize) {
    return new ApiError(413, `File too large: ${filename}`, "FILE_TOO_LARGE", {
      filename,
      maxSize,
    });
  }

  static duplicateFile(filename) {
    return new ApiError(
      409,
      `Duplicate file detected: ${filename}`,
      "DUPLICATE_FILE",
      { filename }
    );
  }
}

module.exports = ApiError;
