const express = require('express');
const multer = require('multer');
const { isValidFileExtension } = require('../services/validation');
const { isDuplicate, getCacheStatus } = require('../utils/duplicateCheck');
const router = express.Router();

// TODO: 모니터링 강화 - 향후 구현 필요
// TODO: 응답 시간 측정 로직 추가 (performance.now() 활용)
// TODO: 처리 단계별 로깅 구현 (winston 또는 console.log 체계화)
// TODO: 업로드 성공/실패 통계 수집
// TODO: Health Check 엔드포인트 추가 (/api/health)

// 리소스 모니터링 통계
const resourceStats = {
  uploadCount: 0,
  failureCount: 0,
  memoryPeakUsage: 0,
  lastCleanup: Date.now(),
  activeUploads: 0 // 현재 처리 중인 업로드 수
};

// 동시 업로드 제한 (서버 안정성 확보)
const MAX_CONCURRENT_UPLOADS = 10;

// 주기적 메모리 정리 스케줄러 (5분마다) - 테스트 환경에서는 비활성화
let memoryCleanupScheduler = null;

if (process.env.NODE_ENV !== 'test') {
  memoryCleanupScheduler = setInterval(() => {
    const memoryStatus = checkMemoryUsage();
    
    // 피크 사용량 업데이트
    if (memoryStatus.used > resourceStats.memoryPeakUsage) {
      resourceStats.memoryPeakUsage = memoryStatus.used;
    }
    
    // 메모리 사용량이 300MB를 초과하면 강제 정리
    if (memoryStatus.used > 300 && global.gc) {
      console.log(`Scheduled memory cleanup triggered. Usage: ${memoryStatus.used}MB`);
      global.gc();
      resourceStats.lastCleanup = Date.now();
    }
    
    // 통계 로깅 (개발 환경에서만)
    if (process.env.NODE_ENV === 'development') {
      console.log(`Resource Stats - Uploads: ${resourceStats.uploadCount}, Failures: ${resourceStats.failureCount}, Peak Memory: ${resourceStats.memoryPeakUsage}MB`);
    }
  }, 5 * 60 * 1000); // 5분

  // 프로세스 종료 시 스케줄러 정리
  process.on('SIGINT', () => {
    if (memoryCleanupScheduler) {
      clearInterval(memoryCleanupScheduler);
      console.log('Memory cleanup scheduler stopped');
    }
  });

  process.on('SIGTERM', () => {
    if (memoryCleanupScheduler) {
      clearInterval(memoryCleanupScheduler);
      console.log('Memory cleanup scheduler stopped');
    }
  });
}

// 메모리 효율성을 위한 향상된 설정
const storage = multer.memoryStorage();

// 메모리 사용량 모니터링 함수
const checkMemoryUsage = () => {
  const memoryUsage = process.memoryUsage();
  const usedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
  const totalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);
  
  // 메모리 사용량이 500MB를 초과하면 경고
  if (usedMB > 500) {
    console.warn(`High memory usage detected: ${usedMB}MB / ${totalMB}MB`);
  }
  
  return { used: usedMB, total: totalMB };
};

// 파일 크기 제한 설정
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB로 확장
const RECOMMENDED_FILE_SIZE = 10 * 1024 * 1024; // 권장 크기 10MB

const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE, // 15MB 제한
    files: 1, // 단일 파일만 허용
    fieldSize: 1024 * 1024, // 1MB 필드 크기 제한
    fields: 10 // 최대 필드 수 제한
  },
  fileFilter: (req, file, cb) => {
    // 메모리 사용량 체크
    const memoryStatus = checkMemoryUsage();
    if (memoryStatus.used > 400) { // 400MB 임계치
      return cb(new Error('Server memory limit reached. Please try again later.'), false);
    }
    
    // 파일 타입 사전 검증 (업로드 전 체크)
    const { isValidFileExtension } = require('../services/validation');
    
    if (!isValidFileExtension(file.originalname)) {
      return cb(new Error('Invalid file type'), false);
    }
    
    // 파일 크기 추가 검증 (클라이언트 사이드 우회 방지)
    if (file.size && file.size > MAX_FILE_SIZE) {
      return cb(new Error('File size exceeds 15MB limit'), false);
    }
    
    cb(null, true);
  }
});

// 향상된 Multer 에러 처리 미들웨어
const handleMulterError = (err, req, res, next) => {
  // 에러 발생 시 실패 통계 업데이트
  resourceStats.failureCount++;
  
  // Multer 관련 에러 처리
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'File size too large. Maximum size is 15MB.',
        error: 'FILE_TOO_LARGE',
        details: {
          maxSize: '15MB',
          recommendedSize: '10MB',
          suggestion: 'For better performance, we recommend keeping files under 10MB.',
          compressionTips: [
            'Use PDF compression tools to reduce file size',
            'Convert images to lower resolution if included',
            'Remove unnecessary formatting or embedded objects',
            'Save as optimized PDF format'
          ]
        }
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Only one file is allowed.',
        error: 'TOO_MANY_FILES'
      });
    }
    if (err.code === 'LIMIT_FIELD_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many form fields.',
        error: 'TOO_MANY_FIELDS'
      });
    }
    if (err.code === 'LIMIT_FIELD_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Form field size too large.',
        error: 'FIELD_TOO_LARGE'
      });
    }
  }
  
  // 커스텀 에러 메시지 처리
  if (err.message === 'Invalid file type') {
    return res.status(400).json({
      success: false,
      message: 'Invalid file type. Allowed types: PDF, DOC, DOCX, TXT',
      error: 'INVALID_FILE_TYPE',
      details: {
        allowedTypes: ['.pdf', '.doc', '.docx', '.txt']
      }
    });
  }
  
  if (err.message === 'Server memory limit reached. Please try again later.') {
    return res.status(503).json({
      success: false,
      message: 'Server is currently under high load. Please try again in a few moments.',
      error: 'SERVER_OVERLOAD',
      details: {
        retryAfter: '30 seconds'
      }
    });
  }
  
  if (err.message === 'File size exceeds 15MB limit') {
    return res.status(413).json({
      success: false,
      message: 'File size exceeds 15MB limit.',
      error: 'FILE_SIZE_EXCEEDED',
      details: {
        maxSize: '15MB',
        recommendedSize: '10MB',
        suggestion: 'Please reduce your file size and try again.',
        compressionTips: [
          'Use PDF compression tools to reduce file size',
          'Remove high-resolution images or photos',
          'Use simpler formatting to reduce file complexity',
          'Consider splitting large documents into sections'
        ]
      }
    });
  }
  
  next(err);
};

router.post('/resume', upload.single('resume'), handleMulterError, async (req, res) => {
  // 동시 업로드 제한 확인 (서버 과부하 방지)
  if (resourceStats.activeUploads >= MAX_CONCURRENT_UPLOADS) {
    return res.status(429).json({
      success: false,
      message: 'Server is busy. Too many concurrent uploads. Please try again later.',
      error: 'TOO_MANY_REQUESTS',
      details: {
        retryAfter: '10 seconds',
        activeUploads: resourceStats.activeUploads
      }
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded.',
      error: 'NO_FILE'
    });
  }

  const file = req.file;
  
  // 빈 파일 검증
  if (!file.buffer || file.buffer.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Empty file is not allowed.',
      error: 'EMPTY_FILE',
      details: {
        filename: file.originalname,
        suggestion: 'Please upload a file with content.'
      }
    });
  }
  
  // 활성 업로드 카운터 증가
  resourceStats.activeUploads++;

  // 중복 검사 (파일 타입 검증은 이미 fileFilter에서 처리됨)
  const forceUpload = req.query.force === 'true';
  const duplicateResult = isDuplicate(file.originalname, file.size, forceUpload);
  
  if (duplicateResult && duplicateResult.isDuplicate) {
    resourceStats.activeUploads--; // 카운터 감소
    return res.status(409).json({
      success: false,
      message: 'This file has already been uploaded recently.',
      error: 'DUPLICATE_FILE',
      details: {
        filename: file.originalname,
        size: `${Math.round(file.size / 1024)}KB`,
        uploadTime: duplicateResult.uploadTime,
        remainingTime: `${duplicateResult.remainingTTL} minutes`,
        suggestion: 'You can upload the same file again using one of the options below.',
        options: [
          `Wait ${duplicateResult.remainingTTL} minutes for automatic cleanup`,
          'Add ?force=true to URL to override duplicate check',
          'Rename the file and upload again',
          'Modify the file content slightly'
        ],
        forceUploadUrl: `${req.originalUrl}?force=true`
      }
    });
  }

  try {
    // 실제 파일 처리 로직 (5초 블로킹 제거)
    // TODO: 향후 파일 저장 로직 구현 필요
    const processedFile = {
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      uploadedAt: new Date().toISOString(),
      // TODO: 실제 저장 경로나 해시값 등 추가 필요
    };

    // 비동기 파일 처리 (블로킹 없이 즉시 응답)
    setImmediate(() => {
      // 백그라운드에서 실제 파일 처리 작업 수행
      // TODO: 파일 스캔, 변환, 저장 등의 작업을 여기서 처리
      if (process.env.NODE_ENV !== 'test') {
        console.log(`Background processing started for file: ${file.originalname}`);
      }
      
      // 파일 처리 완료 후 메모리 정리 (테스트 환경에서는 즉시 실행)
      const cleanupDelay = process.env.NODE_ENV === 'test' ? 0 : 1000;
      
      setTimeout(() => {
        // 메모리 정리를 위한 가비지 컬렉션 힌트
        if (global.gc) {
          global.gc();
          if (process.env.NODE_ENV !== 'test') {
            console.log('Manual garbage collection triggered');
          }
        }
        
        // 처리 완료 로깅 (테스트 환경에서는 로그 출력 안함)
        if (process.env.NODE_ENV !== 'test') {
          console.log(`File processing completed: ${file.originalname}`);
          
          // 메모리 사용량 재확인
          const memoryAfter = checkMemoryUsage();
          console.log(`Memory usage after processing: ${memoryAfter.used}MB`);
        }
        
        // 활성 업로드 카운터 감소 (성공 시)
        resourceStats.activeUploads--;
        
      }, cleanupDelay);
      
      // TODO: 모니터링 - 처리 시간 측정 로직 추가 필요
      // TODO: 모니터링 - 처리 단계별 로깅 구현 필요
    });

    // 성공 통계 업데이트
    resourceStats.uploadCount++;
    
    // 강제 업로드 시 로깅 (테스트 환경에서는 로그 출력 안함)
    if (forceUpload && process.env.NODE_ENV !== 'test') {
      console.log(`Force upload executed for file: ${file.originalname}`);
    }
    
    // 파일 크기 분석 및 피드백
    const fileSizeMB = Math.round(file.size / 1024 / 1024 * 100) / 100; // 소수점 2자리
    const isLargeFile = file.size > RECOMMENDED_FILE_SIZE;
    
    let sizeWarning = null;
    if (isLargeFile) {
      sizeWarning = {
        message: `Your file (${fileSizeMB}MB) is larger than recommended (10MB).`,
        impact: 'This may result in slower upload and processing times.',
        suggestion: 'Consider compressing your file for better performance in the future.'
      };
    }
    
    // 즉시 성공 응답 반환 (사용자 대기 시간 최소화)
    res.status(200).json({
      success: true,
      message: forceUpload ? 'Resume uploaded successfully! (Duplicate check bypassed)' : 'Resume uploaded successfully!',
      data: {
        filename: processedFile.originalName,
        size: processedFile.size,
        sizeFormatted: `${fileSizeMB}MB`,
        mimetype: processedFile.mimetype,
        uploadedAt: processedFile.uploadedAt,
        forceUpload: forceUpload
      },
      ...(sizeWarning && { sizeWarning })
    });

  } catch (error) {
    // 실패 통계 업데이트
    resourceStats.failureCount++;
    resourceStats.activeUploads--; // 카운터 감소
    
    console.error('Error processing resume upload:', error);
    res.status(500).json({
      success: false,
      message: 'Internal Server Error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
