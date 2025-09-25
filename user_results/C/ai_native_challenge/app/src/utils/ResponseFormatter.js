/**
 * 공통 API 응답 형식을 제공하는 클래스
 * Single Responsibility Principle: 응답 형식화만 담당
 */
class ResponseFormatter {
  /**
   * 성공 응답을 생성합니다
   * @param {Object} res - Express response 객체
   * @param {number} statusCode - HTTP 상태 코드
   * @param {string} message - 응답 메시지
   * @param {Object} data - 응답 데이터
   * @param {Object} meta - 메타데이터 (페이지네이션 등)
   */
  static success(
    res,
    statusCode = 200,
    message = "Success",
    data = null,
    meta = null
  ) {
    const response = {
      success: true,
      message,
      timestamp: new Date().toISOString(),
      ...(data && { data }),
      ...(meta && { meta }),
    };

    return res.status(statusCode).json(response);
  }

  /**
   * 에러 응답을 생성합니다
   * @param {Object} res - Express response 객체
   * @param {number} statusCode - HTTP 상태 코드
   * @param {string} message - 에러 메시지
   * @param {string} code - 에러 코드
   * @param {Object} details - 에러 상세 정보
   */
  static error(
    res,
    statusCode = 500,
    message = "Internal Server Error",
    code = null,
    details = null
  ) {
    const response = {
      success: false,
      message,
      timestamp: new Date().toISOString(),
      ...(code && { code }),
      ...(details && { details }),
    };

    // 개발 환경에서만 스택 트레이스 포함
    if (process.env.NODE_ENV === "development" && details?.stack) {
      response.stack = details.stack;
    }

    return res.status(statusCode).json(response);
  }

  /**
   * 페이지네이션 메타데이터를 생성합니다
   * @param {number} page - 현재 페이지
   * @param {number} limit - 페이지당 항목 수
   * @param {number} total - 전체 항목 수
   * @returns {Object} 페이지네이션 메타데이터
   */
  static createPaginationMeta(page, limit, total) {
    const totalPages = Math.ceil(total / limit);

    return {
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * 파일 업로드 성공 응답을 생성합니다
   * @param {Object} res - Express response 객체
   * @param {Object} fileInfo - 파일 정보
   * @param {string} message - 성공 메시지
   */
  static fileUploadSuccess(
    res,
    fileInfo,
    message = "File uploaded successfully"
  ) {
    const data = {
      filename: fileInfo.originalname,
      size: fileInfo.size,
      mimetype: fileInfo.mimetype,
      uploadedAt: new Date().toISOString(),
    };

    return this.success(res, 200, message, data);
  }
}

module.exports = ResponseFormatter;
