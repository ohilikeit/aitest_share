const crypto = require("crypto");

/**
 * 지능형 중복 파일 체크 클래스
 * Single Responsibility Principle: 중복 파일 검증만 담당
 */
class DuplicateChecker {
  constructor() {
    // 파일 해시 기반 중복 체크 (실제 파일 내용 기반)
    this.fileHashes = new Map(); // hash -> { uploadTime, filename, userId }

    // 파일명 기반 임시 중복 체크 (24시간 내)
    this.recentUploads = new Map(); // filename -> { uploadTime, filesize, userId }

    // 중복 체크 설정
    this.config = {
      hashBasedDuplicateWindow: 24 * 60 * 60 * 1000, // 24시간 (해시 기반)
      filenameBasedDuplicateWindow: 60 * 60 * 1000, // 1시간 (파일명 기반)
      maxRecentUploads: 1000, // 최대 저장할 최근 업로드 수
    };
  }

  /**
   * 파일 중복 여부를 지능적으로 체크합니다
   * @param {Object} file - Multer 파일 객체
   * @param {string} userId - 사용자 ID (선택사항)
   * @param {Object} options - 체크 옵션
   * @returns {Object} 중복 체크 결과
   */
  async checkDuplicate(file, userId = null, options = {}) {
    const {
      useHashCheck = true,
      useFilenameCheck = true,
      allowSameUserReupload = true,
    } = options;

    const result = {
      isDuplicate: false,
      reason: null,
      duplicateType: null,
      previousUpload: null,
      suggestions: [],
    };

    try {
      // 1. 파일 해시 기반 중복 체크 (정확한 중복)
      if (useHashCheck) {
        const hashResult = await this.checkHashBasedDuplicate(
          file,
          userId,
          allowSameUserReupload
        );
        if (hashResult.isDuplicate) {
          return {
            ...result,
            isDuplicate: true,
            reason: "동일한 내용의 파일이 이미 업로드되었습니다",
            duplicateType: "content",
            previousUpload: hashResult.previousUpload,
            suggestions: this.generateHashBasedSuggestions(
              hashResult.previousUpload
            ),
          };
        }
      }

      // 2. 파일명 기반 중복 체크 (임시 중복)
      if (useFilenameCheck) {
        const filenameResult = this.checkFilenameBasedDuplicate(
          file,
          userId,
          allowSameUserReupload
        );
        if (filenameResult.isDuplicate) {
          return {
            ...result,
            isDuplicate: true,
            reason: "같은 이름의 파일이 최근에 업로드되었습니다",
            duplicateType: "filename",
            previousUpload: filenameResult.previousUpload,
            suggestions: this.generateFilenameBasedSuggestions(
              filenameResult.previousUpload
            ),
          };
        }
      }

      // 3. 중복이 아닌 경우 파일 정보 기록
      await this.recordFileUpload(file, userId);

      return result;
    } catch (error) {
      console.error("Duplicate check error:", error);
      // 에러 발생 시 안전하게 중복이 아닌 것으로 처리
      return result;
    }
  }

  /**
   * 파일 해시 기반 중복 체크
   * @param {Object} file - 파일 객체
   * @param {string} userId - 사용자 ID
   * @param {boolean} allowSameUserReupload - 같은 사용자 재업로드 허용
   * @returns {Object} 해시 기반 중복 체크 결과
   */
  async checkHashBasedDuplicate(file, userId, allowSameUserReupload) {
    const fileHash = this.calculateFileHash(file);
    const now = Date.now();

    // 기존 해시가 있는지 확인
    if (this.fileHashes.has(fileHash)) {
      const existingFile = this.fileHashes.get(fileHash);
      const timeDiff = now - existingFile.uploadTime;

      // 시간 윈도우 내에서 중복 체크
      if (timeDiff <= this.config.hashBasedDuplicateWindow) {
        // 같은 사용자의 재업로드 허용 여부 확인
        if (!allowSameUserReupload || existingFile.userId !== userId) {
          return {
            isDuplicate: true,
            previousUpload: {
              ...existingFile,
              timeDiff,
              timeDiffFormatted: this.formatTimeDiff(timeDiff),
            },
          };
        }
      }
    }

    return { isDuplicate: false };
  }

  /**
   * 파일명 기반 중복 체크
   * @param {Object} file - 파일 객체
   * @param {string} userId - 사용자 ID
   * @param {boolean} allowSameUserReupload - 같은 사용자 재업로드 허용
   * @returns {Object} 파일명 기반 중복 체크 결과
   */
  checkFilenameBasedDuplicate(file, userId, allowSameUserReupload) {
    const filename = file.originalname;
    const now = Date.now();

    // 기존 파일명이 있는지 확인
    if (this.recentUploads.has(filename)) {
      const existingFile = this.recentUploads.get(filename);
      const timeDiff = now - existingFile.uploadTime;

      // 시간 윈도우 내에서 중복 체크
      if (timeDiff <= this.config.filenameBasedDuplicateWindow) {
        // 같은 사용자의 재업로드 허용 여부 확인
        if (!allowSameUserReupload || existingFile.userId !== userId) {
          return {
            isDuplicate: true,
            previousUpload: {
              ...existingFile,
              timeDiff,
              timeDiffFormatted: this.formatTimeDiff(timeDiff),
            },
          };
        }
      }
    }

    return { isDuplicate: false };
  }

  /**
   * 파일 해시 계산
   * @param {Object} file - 파일 객체
   * @returns {string} 파일 해시
   */
  calculateFileHash(file) {
    return crypto.createHash("sha256").update(file.buffer).digest("hex");
  }

  /**
   * 파일 업로드 기록
   * @param {Object} file - 파일 객체
   * @param {string} userId - 사용자 ID
   */
  async recordFileUpload(file, userId) {
    const now = Date.now();
    const fileHash = this.calculateFileHash(file);
    const filename = file.originalname;

    // 해시 기반 기록
    this.fileHashes.set(fileHash, {
      uploadTime: now,
      filename,
      userId,
      fileSize: file.size,
      mimetype: file.mimetype,
    });

    // 파일명 기반 기록
    this.recentUploads.set(filename, {
      uploadTime: now,
      userId,
      fileSize: file.size,
      mimetype: file.mimetype,
    });

    // 메모리 정리 (오래된 기록 삭제)
    this.cleanupOldRecords();
  }

  /**
   * 오래된 기록 정리
   */
  cleanupOldRecords() {
    const now = Date.now();

    // 해시 기반 기록 정리
    for (const [hash, record] of this.fileHashes.entries()) {
      if (now - record.uploadTime > this.config.hashBasedDuplicateWindow) {
        this.fileHashes.delete(hash);
      }
    }

    // 파일명 기반 기록 정리
    for (const [filename, record] of this.recentUploads.entries()) {
      if (now - record.uploadTime > this.config.filenameBasedDuplicateWindow) {
        this.recentUploads.delete(filename);
      }
    }

    // 최대 개수 제한
    if (this.recentUploads.size > this.config.maxRecentUploads) {
      const entries = Array.from(this.recentUploads.entries());
      entries.sort((a, b) => a[1].uploadTime - b[1].uploadTime);

      const toDelete = entries.slice(
        0,
        entries.length - this.config.maxRecentUploads
      );
      toDelete.forEach(([filename]) => this.recentUploads.delete(filename));
    }
  }

  /**
   * 해시 기반 중복 제안 생성
   * @param {Object} previousUpload - 이전 업로드 정보
   * @returns {Array} 제안 목록
   */
  generateHashBasedSuggestions(previousUpload) {
    const suggestions = [];

    if (previousUpload.timeDiff < 60 * 60 * 1000) {
      // 1시간 내
      suggestions.push(
        "동일한 파일이 최근에 업로드되었습니다. 파일명을 변경하거나 잠시 후 다시 시도해주세요."
      );
    } else {
      suggestions.push(
        "동일한 내용의 파일이 이미 업로드되었습니다. 파일명을 변경하거나 다른 파일을 업로드해주세요."
      );
    }

    if (previousUpload.userId) {
      suggestions.push(
        "이전 업로드와 동일한 사용자입니다. 필요시 파일명을 변경하여 재업로드할 수 있습니다."
      );
    }

    return suggestions;
  }

  /**
   * 파일명 기반 중복 제안 생성
   * @param {Object} previousUpload - 이전 업로드 정보
   * @returns {Array} 제안 목록
   */
  generateFilenameBasedSuggestions(previousUpload) {
    const suggestions = [];

    if (previousUpload.timeDiff < 10 * 60 * 1000) {
      // 10분 내
      suggestions.push(
        "같은 이름의 파일이 최근에 업로드되었습니다. 잠시 후 다시 시도하거나 파일명을 변경해주세요."
      );
    } else {
      suggestions.push(
        "같은 이름의 파일이 최근에 업로드되었습니다. 파일명을 변경하여 업로드해주세요."
      );
    }

    suggestions.push(
      "파일명에 날짜나 버전을 추가하는 것을 고려해보세요. (예: 이력서_20241201.pdf)"
    );

    return suggestions;
  }

  /**
   * 시간 차이를 사람이 읽기 쉬운 형태로 변환
   * @param {number} timeDiff - 시간 차이 (밀리초)
   * @returns {string} 포맷된 시간 차이
   */
  formatTimeDiff(timeDiff) {
    const minutes = Math.floor(timeDiff / (60 * 1000));
    const hours = Math.floor(timeDiff / (60 * 60 * 1000));
    const days = Math.floor(timeDiff / (24 * 60 * 60 * 1000));

    if (days > 0) return `${days}일 전`;
    if (hours > 0) return `${hours}시간 전`;
    if (minutes > 0) return `${minutes}분 전`;
    return "방금 전";
  }

  /**
   * 중복 체크 통계 조회
   * @returns {Object} 통계 정보
   */
  getStats() {
    return {
      totalHashes: this.fileHashes.size,
      totalRecentUploads: this.recentUploads.size,
      config: this.config,
      memoryUsage: {
        hashes: this.fileHashes.size * 100, // 대략적인 메모리 사용량 (bytes)
        recentUploads: this.recentUploads.size * 50,
      },
    };
  }

  /**
   * 중복 체크 설정 업데이트
   * @param {Object} newConfig - 새로운 설정
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * 특정 파일의 중복 체크 기록 삭제
   * @param {string} filename - 파일명
   * @param {string} userId - 사용자 ID
   */
  removeFileRecord(filename, userId) {
    // 파일명 기반 기록 삭제
    if (this.recentUploads.has(filename)) {
      const record = this.recentUploads.get(filename);
      if (!userId || record.userId === userId) {
        this.recentUploads.delete(filename);
      }
    }

    // 해시 기반 기록에서 해당 파일 찾아서 삭제
    for (const [hash, record] of this.fileHashes.entries()) {
      if (
        record.filename === filename &&
        (!userId || record.userId === userId)
      ) {
        this.fileHashes.delete(hash);
        break;
      }
    }
  }
}

// 기존 함수와의 호환성을 위한 래퍼
const duplicateChecker = new DuplicateChecker();

/**
 * 기존 API와의 호환성을 위한 함수
 * @param {string} filename - 파일명
 * @param {number} filesize - 파일 크기
 * @returns {boolean} 중복 여부 (기본적으로 false 반환)
 */
function isDuplicate(filename, filesize) {
  // 기존 로직은 단순히 false를 반환 (실제 중복 체크는 새로운 API 사용)
  return false;
}

module.exports = {
  isDuplicate,
  DuplicateChecker: duplicateChecker,
  // 새로운 API
  checkDuplicate: (file, userId, options) =>
    duplicateChecker.checkDuplicate(file, userId, options),
  getDuplicateStats: () => duplicateChecker.getStats(),
  updateDuplicateConfig: (config) => duplicateChecker.updateConfig(config),
  removeFileRecord: (filename, userId) =>
    duplicateChecker.removeFileRecord(filename, userId),
};
