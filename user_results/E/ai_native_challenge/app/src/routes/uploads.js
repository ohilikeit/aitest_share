const express = require('express');
const multer = require('multer');
const { isValidFileExtension, isValidFileSize, isValidFileName } = require('../services/validation');
const { isDuplicate } = require('../utils/duplicateCheck');
const router = express.Router();

// 동시 업로드 제한 (인메모리 관리)
const MAX_CONCURRENT_UPLOADS = 10;
let activeUploads = 0;

// 인메모리 파일 처리 함수 (외부 의존성 없이)
async function processFileInMemory(file) {
  // 실제 파일 처리 시뮬레이션 (100-200ms 처리 시간)
  const processingTime = Math.random() * 100 + 100; // 100-200ms
  await new Promise(resolve => setTimeout(resolve, processingTime));
  
  // 파일 검증 로직 (인메모리)
  if (file.size === 0) {
    throw new Error('Empty file');
  }
  
  // 파일 메타데이터 추출 (인메모리)
  const fileInfo = {
    name: file.originalname,
    size: file.size,
    type: file.mimetype,
    processedAt: new Date().toISOString()
  };
  
  // 성능 메트릭 업데이트 (인메모리)
  updatePerformanceMetrics(processingTime, true);
  
  return fileInfo;
}

// 성능 메트릭 관리 (인메모리 객체)
const performanceMetrics = {
  totalUploads: 0,
  successfulUploads: 0,
  failedUploads: 0,
  averageProcessingTime: 0,
  memoryUsage: process.memoryUsage()
};

// 성능 메트릭 업데이트 함수
function updatePerformanceMetrics(processingTime, success) {
  performanceMetrics.totalUploads++;
  if (success) {
    performanceMetrics.successfulUploads++;
  } else {
    performanceMetrics.failedUploads++;
  }
  
  // 평균 처리 시간 계산 (인메모리)
  performanceMetrics.averageProcessingTime = 
    (performanceMetrics.averageProcessingTime + processingTime) / 2;
  
  // 메모리 사용량 업데이트
  performanceMetrics.memoryUsage = process.memoryUsage();
}

const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  // 파일 크기 제한 추가 (20MB)
  limits: { 
    fileSize: 20 * 1024 * 1024, // 20MB 제한
    files: 1, // 파일 1개만 허용
    fieldSize: 1024 * 1024 // 1MB 필드 크기 제한
  },
  // 파일 타입 검증 추가
  fileFilter: (req, file, cb) => {
    if (isValidFileExtension(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

router.post('/resume', upload.single('resume'), async (req, res) => {
  // 동시 업로드 수 제한 체크
  if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
    return res.status(503).json({
      status: 'error',
      message: 'Server busy, please try again later',
      code: 'SERVER_BUSY'
    });
  }

  if (!req.file) {
    return res.status(400).json({
      status: 'error',
      message: 'No file uploaded',
      code: 'NO_FILE'
    });
  }

  const file = req.file;

  // 파일명 검증 추가
  if (!isValidFileName(file.originalname)) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid file name',
      code: 'INVALID_FILENAME'
    });
  }

  // 파일 확장자 검증
  if (!isValidFileExtension(file.originalname)) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.',
      code: 'INVALID_FILE_TYPE'
    });
  }

  // 파일 크기 검증 추가
  if (!isValidFileSize(file.size)) {
    return res.status(413).json({
      status: 'error',
      message: 'File too large. Maximum file size is 20MB.',
      code: 'FILE_TOO_LARGE'
    });
  }

  // 중복 파일 체크
  if (isDuplicate(file.originalname, file.size)) {
    return res.status(409).json({
      status: 'error',
      message: 'Duplicate file detected',
      code: 'DUPLICATE_FILE'
    });
  }

  // 동시 업로드 카운터 증가
  activeUploads++;
  
  try {
    // 5초 강제 지연 제거 - 실제 파일 처리 로직으로 대체
    // await new Promise(resolve => setTimeout(resolve, 5000)); // 제거됨
    
    // 실제 파일 처리 시뮬레이션 (인메모리 처리)
    await processFileInMemory(file);

    res.status(200).json({
      status: 'success',
      message: 'Resume uploaded successfully!',
      data: {
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        processedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error processing resume upload:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal Server Error',
      code: 'UPLOAD_FAILED'
    });
  } finally {
    // 동시 업로드 카운터 감소
    activeUploads--;
  }
});

module.exports = router;
