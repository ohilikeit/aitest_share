const express = require("express");
const { validateFileExtension } = require("../services/validation");
const {
  checkDuplicate,
  getDuplicateStats,
  removeFileRecord,
} = require("../utils/duplicateCheck");
const ResponseFormatter = require("../utils/ResponseFormatter");
const ApiError = require("../utils/ApiError");
const ErrorHandler = require("../utils/errorHandler");
const FileProcessor = require("../services/FileProcessor");
const UploadOptimizer = require("../utils/UploadOptimizer");
const RetryManager = require("../utils/RetryManager");
const UploadMonitor = require("../utils/UploadMonitor");
const router = express.Router();

// 최적화된 업로드 설정
const upload = UploadOptimizer.createOptimizedUpload({
  maxFileSize: UploadOptimizer.getDynamicFileSizeLimit(
    UploadOptimizer.getCurrentTimeSlot()
  ),
});

router.post(
  "/resume",
  upload.single("resume"),
  ErrorHandler.asyncHandler(async (req, res) => {
    const startTime = Date.now();
    let uploadId = null;

    try {
      // 파일 업로드 검증
      if (!req.file) {
        throw ApiError.badRequest("No file uploaded");
      }

      const file = req.file;

      // 업로드 모니터링 시작
      uploadId = UploadMonitor.recordUploadStart(file, req);

      // 파일 확장자 검증
      validateFileExtension(file.originalname);

      // 지능형 중복 파일 검증
      const duplicateResult = await checkDuplicate(file, null, {
        useHashCheck: true,
        useFilenameCheck: true,
        allowSameUserReupload: true,
      });

      if (duplicateResult.isDuplicate) {
        // 중복 파일 에러에 상세 정보 포함
        const error = ApiError.duplicateFile(file.originalname);
        error.details = {
          reason: duplicateResult.reason,
          duplicateType: duplicateResult.duplicateType,
          previousUpload: duplicateResult.previousUpload,
          suggestions: duplicateResult.suggestions,
        };
        throw error;
      }

      // 재시도 메커니즘을 사용한 파일 처리
      const result = await RetryManager.retryFileUpload(async () => {
        return await FileProcessor.processFile(file, {
          validateContent: true,
          extractMetadata: true,
        });
      }, file);

      // 성능 메트릭 수집
      const metrics = UploadOptimizer.collectUploadMetrics(
        req,
        file,
        startTime
      );
      const suggestions =
        UploadOptimizer.generateOptimizationSuggestions(metrics);

      // 업로드 완료 기록
      UploadMonitor.recordUploadComplete(uploadId, true);

      // 성공 응답 (메타데이터 포함)
      return ResponseFormatter.success(
        res,
        200,
        "Resume uploaded successfully!",
        {
          ...result,
          metrics: {
            processingTime: metrics.processingTime,
            uploadSpeed: Math.round(metrics.uploadSpeed),
            suggestions,
          },
        }
      );
    } catch (error) {
      // 업로드 실패 기록
      if (uploadId) {
        UploadMonitor.recordUploadComplete(uploadId, false, error);
      }

      // 에러 재발생
      throw error;
    }
  })
);

/**
 * 업로드 통계 조회
 */
router.get(
  "/stats",
  ErrorHandler.asyncHandler(async (req, res) => {
    const stats = UploadMonitor.getUploadStats();
    return ResponseFormatter.success(
      res,
      200,
      "Upload statistics retrieved",
      stats
    );
  })
);

/**
 * 시간대별 성능 분석
 */
router.get(
  "/analysis",
  ErrorHandler.asyncHandler(async (req, res) => {
    const analysis = UploadMonitor.getHourlyAnalysis();
    return ResponseFormatter.success(
      res,
      200,
      "Upload analysis retrieved",
      analysis
    );
  })
);

/**
 * 파일 처리 상태 조회
 */
router.get(
  "/status/:fileId",
  ErrorHandler.asyncHandler(async (req, res) => {
    const { fileId } = req.params;
    const status = FileProcessor.getProcessingStatus(fileId);

    if (status.status === "not_found") {
      throw ApiError.notFound(`File processing status not found: ${fileId}`);
    }

    return ResponseFormatter.success(
      res,
      200,
      "Processing status retrieved",
      status
    );
  })
);

/**
 * 파일 처리 통계 조회
 */
router.get(
  "/processing-stats",
  ErrorHandler.asyncHandler(async (req, res) => {
    const stats = FileProcessor.getProcessingStats();
    return ResponseFormatter.success(
      res,
      200,
      "Processing statistics retrieved",
      stats
    );
  })
);

/**
 * 재시도 설정 조회
 */
router.get(
  "/retry-config",
  ErrorHandler.asyncHandler(async (req, res) => {
    const config = RetryManager.getRetryStats();
    return ResponseFormatter.success(
      res,
      200,
      "Retry configuration retrieved",
      config
    );
  })
);

/**
 * 중복 파일 체크 통계 조회
 */
router.get(
  "/duplicate-stats",
  ErrorHandler.asyncHandler(async (req, res) => {
    const stats = getDuplicateStats();
    return ResponseFormatter.success(
      res,
      200,
      "Duplicate check statistics retrieved",
      stats
    );
  })
);

/**
 * 특정 파일의 중복 체크 기록 삭제
 */
router.delete(
  "/duplicate-record/:filename",
  ErrorHandler.asyncHandler(async (req, res) => {
    const { filename } = req.params;
    const { userId } = req.query; // 선택적 사용자 ID

    removeFileRecord(filename, userId);

    return ResponseFormatter.success(
      res,
      200,
      `Duplicate record removed for file: ${filename}`,
      { filename, userId }
    );
  })
);

/**
 * 중복 파일 체크 설정 업데이트
 */
router.put(
  "/duplicate-config",
  ErrorHandler.asyncHandler(async (req, res) => {
    const { updateDuplicateConfig } = require("../utils/duplicateCheck");
    const newConfig = req.body;

    updateDuplicateConfig(newConfig);

    return ResponseFormatter.success(
      res,
      200,
      "Duplicate check configuration updated",
      newConfig
    );
  })
);

/**
 * 파일 중복 체크 (업로드 전 미리 확인)
 */
router.post(
  "/check-duplicate",
  ErrorHandler.asyncHandler(async (req, res) => {
    const { filename, filesize, filehash } = req.body;

    if (!filename || !filesize) {
      throw ApiError.badRequest("filename and filesize are required");
    }

    // 가상의 파일 객체 생성 (실제 업로드 없이 중복 체크)
    const mockFile = {
      originalname: filename,
      size: filesize,
      buffer: filehash ? Buffer.from(filehash, "hex") : Buffer.from("mock"),
      mimetype: "application/octet-stream",
    };

    const duplicateResult = await checkDuplicate(mockFile, null, {
      useHashCheck: !!filehash,
      useFilenameCheck: true,
      allowSameUserReupload: true,
    });

    return ResponseFormatter.success(
      res,
      200,
      "Duplicate check completed",
      duplicateResult
    );
  })
);

module.exports = router;
