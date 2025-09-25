/**
 * 업로드 모니터링 클래스
 * Single Responsibility Principle: 업로드 모니터링만 담당
 */
class UploadMonitor {
  constructor() {
    this.metrics = {
      totalUploads: 0,
      successfulUploads: 0,
      failedUploads: 0,
      averageProcessingTime: 0,
      peakHourUploads: 0,
      totalDataTransferred: 0,
    };

    this.hourlyStats = new Map();
    this.recentUploads = [];
    this.maxRecentUploads = 100;
  }

  /**
   * 업로드 시작 기록
   * @param {Object} file - 파일 정보
   * @param {Object} req - 요청 객체
   * @returns {string} 업로드 ID
   */
  recordUploadStart(file, req) {
    const uploadId = this.generateUploadId();
    const startTime = Date.now();

    const uploadRecord = {
      id: uploadId,
      filename: file.originalname,
      fileSize: file.size,
      startTime,
      endTime: null,
      status: "processing",
      processingTime: null,
      userAgent: req.get("User-Agent"),
      ip: req.ip || req.connection.remoteAddress,
      timestamp: new Date().toISOString(),
    };

    this.recentUploads.push(uploadRecord);

    // 최근 업로드 목록 크기 제한
    if (this.recentUploads.length > this.maxRecentUploads) {
      this.recentUploads.shift();
    }

    this.updateHourlyStats(startTime, "start");

    console.log(
      `Upload started: ${uploadId} - ${file.originalname} (${file.size} bytes)`
    );

    return uploadId;
  }

  /**
   * 업로드 완료 기록
   * @param {string} uploadId - 업로드 ID
   * @param {boolean} success - 성공 여부
   * @param {Object} error - 에러 정보 (실패 시)
   */
  recordUploadComplete(uploadId, success, error = null) {
    const uploadRecord = this.recentUploads.find(
      (upload) => upload.id === uploadId
    );

    if (!uploadRecord) {
      console.warn(`Upload record not found: ${uploadId}`);
      return;
    }

    const endTime = Date.now();
    const processingTime = endTime - uploadRecord.startTime;

    uploadRecord.endTime = endTime;
    uploadRecord.processingTime = processingTime;
    uploadRecord.status = success ? "completed" : "failed";
    uploadRecord.error = error;

    // 메트릭 업데이트
    this.metrics.totalUploads++;

    if (success) {
      this.metrics.successfulUploads++;
      this.metrics.totalDataTransferred += uploadRecord.fileSize;
    } else {
      this.metrics.failedUploads++;
    }

    // 평균 처리 시간 업데이트
    this.updateAverageProcessingTime(processingTime);

    this.updateHourlyStats(endTime, success ? "success" : "failure");

    const status = success ? "completed" : "failed";
    console.log(
      `Upload ${status}: ${uploadId} - ${uploadRecord.filename} (${processingTime}ms)`
    );
  }

  /**
   * 평균 처리 시간 업데이트
   * @param {number} processingTime - 처리 시간
   */
  updateAverageProcessingTime(processingTime) {
    const totalSuccessful = this.metrics.successfulUploads;

    if (totalSuccessful === 1) {
      this.metrics.averageProcessingTime = processingTime;
    } else {
      // 이동 평균 계산
      this.metrics.averageProcessingTime =
        (this.metrics.averageProcessingTime * (totalSuccessful - 1) +
          processingTime) /
        totalSuccessful;
    }
  }

  /**
   * 시간대별 통계 업데이트
   * @param {number} timestamp - 타임스탬프
   * @param {string} event - 이벤트 타입 (start, success, failure)
   */
  updateHourlyStats(timestamp, event) {
    const hour = new Date(timestamp).getHours();
    const hourKey = `${hour}:00`;

    if (!this.hourlyStats.has(hourKey)) {
      this.hourlyStats.set(hourKey, {
        hour: hourKey,
        uploads: 0,
        successes: 0,
        failures: 0,
        totalProcessingTime: 0,
        totalDataTransferred: 0,
      });
    }

    const stats = this.hourlyStats.get(hourKey);

    switch (event) {
      case "start":
        stats.uploads++;
        break;
      case "success":
        stats.successes++;
        break;
      case "failure":
        stats.failures++;
        break;
    }
  }

  /**
   * 성능 경고 체크
   * @returns {Array} 경고 메시지 배열
   */
  checkPerformanceWarnings() {
    const warnings = [];

    // 실패율 체크 (10% 이상)
    const failureRate = this.metrics.failedUploads / this.metrics.totalUploads;
    if (failureRate > 0.1 && this.metrics.totalUploads > 10) {
      warnings.push({
        type: "high_failure_rate",
        message: `높은 실패율 감지: ${(failureRate * 100).toFixed(1)}%`,
        severity: "warning",
        value: failureRate,
      });
    }

    // 평균 처리 시간 체크 (5초 이상)
    if (this.metrics.averageProcessingTime > 5000) {
      warnings.push({
        type: "slow_processing",
        message: `느린 처리 시간: ${this.metrics.averageProcessingTime.toFixed(
          0
        )}ms`,
        severity: "warning",
        value: this.metrics.averageProcessingTime,
      });
    }

    // 피크 시간대 체크
    const currentHour = new Date().getHours();
    const currentHourStats = this.hourlyStats.get(`${currentHour}:00`);

    if (currentHourStats && currentHourStats.uploads > 50) {
      warnings.push({
        type: "peak_hour",
        message: `피크 시간대 감지: ${currentHour}:00 (${currentHourStats.uploads}건)`,
        severity: "info",
        value: currentHourStats.uploads,
      });
    }

    return warnings;
  }

  /**
   * 업로드 통계 조회
   * @returns {Object} 업로드 통계
   */
  getUploadStats() {
    const successRate =
      this.metrics.totalUploads > 0
        ? (this.metrics.successfulUploads / this.metrics.totalUploads) * 100
        : 0;

    return {
      ...this.metrics,
      successRate: Math.round(successRate * 100) / 100,
      hourlyStats: Array.from(this.hourlyStats.values()),
      recentUploads: this.recentUploads.slice(-10), // 최근 10건
      warnings: this.checkPerformanceWarnings(),
    };
  }

  /**
   * 시간대별 성능 분석
   * @returns {Object} 시간대별 분석 결과
   */
  getHourlyAnalysis() {
    const analysis = {
      peakHours: [],
      offPeakHours: [],
      recommendations: [],
    };

    const hourlyData = Array.from(this.hourlyStats.values());

    if (hourlyData.length === 0) {
      return analysis;
    }

    // 평균 업로드 수 계산
    const avgUploads =
      hourlyData.reduce((sum, hour) => sum + hour.uploads, 0) /
      hourlyData.length;

    // 피크/오프피크 시간대 분류
    hourlyData.forEach((hour) => {
      if (hour.uploads > avgUploads * 1.5) {
        analysis.peakHours.push({
          hour: hour.hour,
          uploads: hour.uploads,
          successRate:
            hour.uploads > 0 ? (hour.successes / hour.uploads) * 100 : 0,
        });
      } else if (hour.uploads < avgUploads * 0.5) {
        analysis.offPeakHours.push({
          hour: hour.hour,
          uploads: hour.uploads,
          successRate:
            hour.uploads > 0 ? (hour.successes / hour.uploads) * 100 : 0,
        });
      }
    });

    // 권장사항 생성
    if (analysis.peakHours.length > 0) {
      analysis.recommendations.push(
        "피크 시간대에 서버 리소스를 늘리거나 로드 밸런싱을 고려하세요"
      );
    }

    if (analysis.offPeakHours.length > 0) {
      analysis.recommendations.push(
        "오프피크 시간대에 배치 작업이나 유지보수를 수행하세요"
      );
    }

    return analysis;
  }

  /**
   * 업로드 ID 생성
   * @returns {string} 업로드 ID
   */
  generateUploadId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `upload_${timestamp}_${random}`;
  }

  /**
   * 메트릭 리셋
   */
  resetMetrics() {
    this.metrics = {
      totalUploads: 0,
      successfulUploads: 0,
      failedUploads: 0,
      averageProcessingTime: 0,
      peakHourUploads: 0,
      totalDataTransferred: 0,
    };

    this.hourlyStats.clear();
    this.recentUploads = [];

    console.log("Upload metrics reset");
  }
}

module.exports = new UploadMonitor();
