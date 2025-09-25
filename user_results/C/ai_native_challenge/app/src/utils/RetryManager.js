/**
 * 재시도 관리자 클래스
 * Single Responsibility Principle: 재시도 로직만 담당
 */
class RetryManager {
  constructor() {
    this.maxRetries = 3;
    this.baseDelay = 1000; // 1초
    this.maxDelay = 10000; // 10초
    this.backoffMultiplier = 2;
  }

  /**
   * 지수 백오프를 사용한 재시도 실행
   * @param {Function} operation - 실행할 비동기 함수
   * @param {Object} options - 재시도 옵션
   * @returns {Promise} 실행 결과
   */
  async executeWithRetry(operation, options = {}) {
    const {
      maxRetries = this.maxRetries,
      baseDelay = this.baseDelay,
      maxDelay = this.maxDelay,
      backoffMultiplier = this.backoffMultiplier,
      retryCondition = this.defaultRetryCondition,
    } = options;

    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await operation();

        // 성공 시 로깅
        if (attempt > 0) {
          console.log(`Operation succeeded after ${attempt} retries`);
        }

        return result;
      } catch (error) {
        lastError = error;

        // 재시도 조건 확인
        if (attempt === maxRetries || !retryCondition(error)) {
          console.error(
            `Operation failed after ${attempt + 1} attempts:`,
            error.message
          );
          throw error;
        }

        // 재시도 지연 계산
        const delay = this.calculateDelay(
          attempt,
          baseDelay,
          maxDelay,
          backoffMultiplier
        );

        console.warn(
          `Attempt ${attempt + 1} failed, retrying in ${delay}ms:`,
          error.message
        );

        // 지연 대기
        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  /**
   * 기본 재시도 조건
   * @param {Error} error - 에러 객체
   * @returns {boolean} 재시도 여부
   */
  defaultRetryCondition(error) {
    // 네트워크 관련 에러
    if (
      error.code === "ECONNRESET" ||
      error.code === "ETIMEDOUT" ||
      error.code === "ENOTFOUND"
    ) {
      return true;
    }

    // HTTP 상태 코드 기반 재시도
    if (error.statusCode) {
      return error.statusCode >= 500 || error.statusCode === 429; // 서버 에러 또는 Rate Limit
    }

    // 특정 에러 메시지
    const retryableMessages = [
      "timeout",
      "connection",
      "network",
      "temporary",
      "busy",
      "overloaded",
    ];

    return retryableMessages.some((msg) =>
      error.message.toLowerCase().includes(msg)
    );
  }

  /**
   * 재시도 지연 시간 계산
   * @param {number} attempt - 현재 시도 횟수
   * @param {number} baseDelay - 기본 지연 시간
   * @param {number} maxDelay - 최대 지연 시간
   * @param {number} backoffMultiplier - 백오프 배수
   * @returns {number} 지연 시간 (ms)
   */
  calculateDelay(attempt, baseDelay, maxDelay, backoffMultiplier) {
    // 지수 백오프 with jitter
    const exponentialDelay = baseDelay * Math.pow(backoffMultiplier, attempt);
    const jitter = Math.random() * 0.1 * exponentialDelay; // 10% jitter
    const delay = Math.min(exponentialDelay + jitter, maxDelay);

    return Math.floor(delay);
  }

  /**
   * 지연 대기
   * @param {number} ms - 대기 시간 (밀리초)
   * @returns {Promise} 대기 완료 Promise
   */
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 파일 업로드 전용 재시도 실행
   * @param {Function} uploadOperation - 업로드 함수
   * @param {Object} file - 파일 정보
   * @returns {Promise} 업로드 결과
   */
  async retryFileUpload(uploadOperation, file) {
    const startTime = Date.now();

    try {
      const result = await this.executeWithRetry(uploadOperation, {
        maxRetries: 3,
        baseDelay: 2000, // 파일 업로드는 더 긴 지연
        maxDelay: 15000,
        retryCondition: (error) => {
          // 파일 업로드 특화 재시도 조건
          if (this.defaultRetryCondition(error)) {
            return true;
          }

          // 파일 관련 에러 중 재시도 가능한 것들
          if (
            error.message.includes("temporary") ||
            error.message.includes("busy") ||
            error.message.includes("overloaded")
          ) {
            return true;
          }

          return false;
        },
      });

      const totalTime = Date.now() - startTime;
      console.log(
        `File upload completed successfully in ${totalTime}ms after retries`
      );

      return result;
    } catch (error) {
      const totalTime = Date.now() - startTime;
      console.error(
        `File upload failed after all retries (${totalTime}ms):`,
        error.message
      );
      throw error;
    }
  }

  /**
   * 재시도 통계 조회
   * @returns {Object} 재시도 통계
   */
  getRetryStats() {
    return {
      maxRetries: this.maxRetries,
      baseDelay: this.baseDelay,
      maxDelay: this.maxDelay,
      backoffMultiplier: this.backoffMultiplier,
    };
  }
}

module.exports = new RetryManager();
