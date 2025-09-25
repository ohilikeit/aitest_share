const express = require('express');
const multer = require('multer');
const { isValidFileExtension } = require('../services/validation');
const { isDuplicate, getStoredFilesCount, clearStoredFiles } = require('../utils/duplicateCheck');
const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB 제한
    files: 1
  }
});

router.post('/resume', upload.single('resume'), async (req, res) => {
  // Multer 에러 처리
  if (req.fileValidationError) {
    return res.status(400).json({
      success: false,
      error: req.fileValidationError,
      code: 'FILE_VALIDATION_ERROR'
    });
  }
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'No file uploaded.',
      code: 'NO_FILE'
    });
  }

  const file = req.file;

  if (!isValidFileExtension(file.originalname)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.',
      code: 'INVALID_FILE_TYPE'
    });
  }

  if (isDuplicate(file.originalname, file.size)) {
    return res.status(409).json({
      success: false,
      error: 'Duplicate file detected. This file has already been uploaded.',
      code: 'DUPLICATE_FILE'
    });
  }

  try {
    // 파일 처리 로직 (실제 업로드 처리)
    // 5초 지연 제거로 응답 시간 대폭 개선

    res.status(200).json({
      success: true,
      message: 'Resume uploaded successfully!',
      data: {
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype
      }
    });
  } catch (error) {
    console.error('Error processing resume upload:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error. Please try again later.',
      code: 'INTERNAL_ERROR'
    });
  }
});

// 메모리 상태 조회 엔드포인트
router.get('/status', (req, res) => {
  const memoryUsage = process.memoryUsage();
  const storedFilesCount = getStoredFilesCount();
  
  res.status(200).json({
    success: true,
    data: {
      memory: {
        rss: Math.round(memoryUsage.rss / 1024 / 1024) + ' MB',
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + ' MB',
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + ' MB',
        external: Math.round(memoryUsage.external / 1024 / 1024) + ' MB'
      },
      storedFiles: {
        count: storedFilesCount,
        maxLimit: 1000
      }
    }
  });
});

// 메모리 정리 엔드포인트 (관리자용)
router.post('/clear-memory', (req, res) => {
  clearStoredFiles();
  const memoryUsage = process.memoryUsage();
  
  res.status(200).json({
    success: true,
    message: 'Memory cleared successfully',
    data: {
      memory: {
        rss: Math.round(memoryUsage.rss / 1024 / 1024) + ' MB',
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + ' MB',
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + ' MB',
        external: Math.round(memoryUsage.external / 1024 / 1024) + ' MB'
      }
    }
  });
});

// Multer 에러 핸들링 미들웨어
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File size too large. Maximum size is 10MB.',
        code: 'FILE_TOO_LARGE'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files. Only one file is allowed.',
        code: 'TOO_MANY_FILES'
      });
    }
  }
  next(error);
});

module.exports = router;
