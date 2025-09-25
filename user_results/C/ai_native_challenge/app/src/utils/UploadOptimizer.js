const multer = require("multer");
const path = require("path");

/**
 * 업로드 최적화 유틸리티 클래스
 * Single Responsibility Principle: 업로드 최적화만 담당
 */
class UploadOptimizer {
  constructor() {
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
    this.allowedMimeTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
  }

  /**
   * 최적화된 Multer 설정 생성
   * @param {Object} options - 설정 옵션
   * @returns {Object} Multer 설정
   */
  createOptimizedUpload(options = {}) {
    const config = {
      storage: this.createOptimizedStorage(options),
      limits: this.createOptimizedLimits(options),
      fileFilter: this.createFileFilter(options),
      preservePath: false,
    };

    return multer(config);
  }

  /**
   * 최적화된 스토리지 설정 (인메모리 스토리지 사용)
   * @param {Object} options - 설정 옵션
   * @returns {Object} Multer 스토리지
   */
  createOptimizedStorage(options = {}) {
    // 항상 인메모리 스토리지 사용 - 성능 최적화
    return multer.memoryStorage();
  }

  /**
   * 최적화된 제한 설정
   * @param {Object} options - 설정 옵션
   * @returns {Object} Multer 제한 설정
   */
  createOptimizedLimits(options = {}) {
    return {
      fileSize: options.maxFileSize || this.maxFileSize,
      files: options.maxFiles || 1,
      fields: options.maxFields || 10,
      fieldNameSize: options.maxFieldNameSize || 100,
      fieldSize: options.maxFieldSize || 1000000,
      parts: options.maxParts || 1000,
      headerPairs: options.maxHeaderPairs || 2000,
    };
  }

  /**
   * 파일 필터 생성
   * @param {Object} options - 설정 옵션
   * @returns {Function} 파일 필터 함수
   */
  createFileFilter(options = {}) {
    return (req, file, cb) => {
      try {
        // MIME 타입 검증
        if (!this.allowedMimeTypes.includes(file.mimetype)) {
          return cb(
            new Error(
              `Invalid file type: ${
                file.mimetype
              }. Allowed types: ${this.allowedMimeTypes.join(", ")}`
            ),
            false
          );
        }

        // 파일 확장자 검증
        const ext = path.extname(file.originalname).toLowerCase();
        const allowedExtensions = [".pdf", ".doc", ".docx", ".txt"];

        if (!allowedExtensions.includes(ext)) {
          return cb(
            new Error(
              `Invalid file extension: ${ext}. Allowed extensions: ${allowedExtensions.join(
                ", "
              )}`
            ),
            false
          );
        }

        // 파일명 검증
        if (!this.isValidFilename(file.originalname)) {
          return cb(new Error("Invalid filename"), false);
        }

        cb(null, true);
      } catch (error) {
        cb(error, false);
      }
    };
  }

  /**
   * 파일명 유효성 검증
   * @param {string} filename - 파일명
   * @returns {boolean} 유효성 여부
   */
  isValidFilename(filename) {
    if (!filename || filename.length === 0) return false;
    if (filename.length > 255) return false;

    // 위험한 문자 검사
    const dangerousChars = /[<>:"/\\|?*\x00-\x1f]/;
    if (dangerousChars.test(filename)) return false;

    // 예약된 파일명 검사
    const reservedNames = [
      "CON",
      "PRN",
      "AUX",
      "NUL",
      "COM1",
      "COM2",
      "COM3",
      "COM4",
      "COM5",
      "COM6",
      "COM7",
      "COM8",
      "COM9",
      "LPT1",
      "LPT2",
      "LPT3",
      "LPT4",
      "LPT5",
      "LPT6",
      "LPT7",
      "LPT8",
      "LPT9",
    ];

    const nameWithoutExt = path.parse(filename).name.toUpperCase();
    if (reservedNames.includes(nameWithoutExt)) return false;

    return true;
  }

  /**
   * 업로드 성능 메트릭 수집
   * @param {Object} req - Express request 객체
   * @param {Object} file - 업로드된 파일
   * @param {number} startTime - 시작 시간
   * @returns {Object} 성능 메트릭
   */
  collectUploadMetrics(req, file, startTime) {
    const endTime = Date.now();
    const processingTime = endTime - startTime;

    return {
      filename: file.originalname,
      fileSize: file.size,
      processingTime,
      uploadSpeed: file.size / (processingTime / 1000), // bytes per second
      timestamp: new Date().toISOString(),
      userAgent: req.get("User-Agent"),
      ip: req.ip || req.connection.remoteAddress,
    };
  }

  /**
   * 업로드 최적화 제안 생성
   * @param {Object} metrics - 성능 메트릭
   * @returns {Array} 최적화 제안
   */
  generateOptimizationSuggestions(metrics) {
    const suggestions = [];

    if (metrics.processingTime > 3000) {
      suggestions.push("파일 크기를 줄이거나 압축을 고려해보세요");
    }

    if (metrics.uploadSpeed < 100000) {
      // 100KB/s 미만
      suggestions.push("네트워크 연결 상태를 확인해보세요");
    }

    if (metrics.fileSize > 5 * 1024 * 1024) {
      // 5MB 초과
      suggestions.push("대용량 파일의 경우 청크 업로드를 고려해보세요");
    }

    return suggestions;
  }

  /**
   * 동적 파일 크기 제한 설정
   * @param {string} timeOfDay - 시간대 (peak, normal, off-peak)
   * @returns {number} 파일 크기 제한 (bytes)
   */
  getDynamicFileSizeLimit(timeOfDay = "normal") {
    const limits = {
      peak: 5 * 1024 * 1024, // 5MB (피크 시간)
      normal: 10 * 1024 * 1024, // 10MB (일반 시간)
      "off-peak": 20 * 1024 * 1024, // 20MB (오프 피크 시간)
    };

    return limits[timeOfDay] || limits.normal;
  }

  /**
   * 현재 시간대 판단
   * @returns {string} 시간대 (peak, normal, off-peak)
   */
  getCurrentTimeSlot() {
    const hour = new Date().getHours();

    // 피크 시간: 9-11시, 14-16시
    if ((hour >= 9 && hour <= 11) || (hour >= 14 && hour <= 16)) {
      return "peak";
    }

    // 오프 피크 시간: 22-6시
    if (hour >= 22 || hour <= 6) {
      return "off-peak";
    }

    return "normal";
  }
}

module.exports = new UploadOptimizer();
