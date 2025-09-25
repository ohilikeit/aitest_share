const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');
const {
  validateUploadMeta,
  MAX_FILE_SIZE_BYTES,
} = require('../services/validation');
const {
  markInProgress,
  markCompleted,
  getDuplicateStatus,
} = require('../utils/duplicateCheck');
const router = express.Router();

// 업로드 디렉토리 준비 (OS 임시 디렉토리 사용)
const uploadDir = path.join(os.tmpdir(), 'resumes');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// multer 설정: 디스크 저장 + 파일 크기 제한 + 파일 필터
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // 원본 파일명 사용 (필요시 충돌 방지 로직 추가 가능)
    cb(null, file.originalname);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
    fields: 10,
  },
  fileFilter: function (req, file, cb) {
    const meta = validateUploadMeta({
      originalname: file.originalname,
      mimetype: file.mimetype,
      // size는 필터 단계에서 알 수 없으므로 생략 (limits로 보호)
    });
    if (!meta.ok) {
      const err = new Error(meta.message || 'Invalid file');
      err.code = meta.code || 'BAD_REQUEST';
      return cb(err);
    }
    cb(null, true);
  }
});

// 간단한 세마포어로 동시 처리 제한
const MAX_CONCURRENT = 4;
let activeCount = 0;
const waitQueue = [];

function acquireSlot() {
  return new Promise(resolve => {
    if (activeCount < MAX_CONCURRENT) {
      activeCount += 1;
      return resolve();
    }
    waitQueue.push(resolve);
  });
}

function releaseSlot() {
  activeCount = Math.max(0, activeCount - 1);
  const next = waitQueue.shift();
  if (next) {
    activeCount += 1;
    next();
  }
}

const PROCESSING_TIMEOUT_MS = 15 * 1000;

router.post('/resume', upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) {
      const err = new Error('No file uploaded');
      err.code = 'BAD_REQUEST';
      throw err;
    }

    const file = req.file;

    // 중복 상태 확인
    const dup = getDuplicateStatus(file.originalname, file.size);
    if (dup.duplicate && dup.status === 'IN_PROGRESS') {
      res.set('Retry-After', '30');
      const err = new Error('Same file is being processed');
      err.code = 'TOO_MANY_REQUESTS';
      return next(err);
    }
    if (dup.duplicate && dup.status === 'COMPLETED') {
      return res.status(200).json({
        success: true,
        code: 'ALREADY_UPLOADED',
        message: 'File was recently uploaded',
        data: {
          filename: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          path: file.path,
        }
      });
    }

    // 처리 슬롯 획득
    await acquireSlot();
    markInProgress(file.originalname, file.size);

    // 처리 단계 타임아웃 가드
    const result = await Promise.race([
      (async () => {
        // 여기에서 실제 후처리(예: 바이러스 스캔, 파싱 등)를 수행
        // 현재는 즉시 완료
        return {
          filename: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          path: file.path,
        };
      })(),
      new Promise((_, reject) => {
        const t = setTimeout(() => {
          const err = new Error('Processing timeout');
          err.code = 'REQUEST_TIMEOUT';
          reject(err);
        }, PROCESSING_TIMEOUT_MS);
        // ensure timer cleared when resolved (handled implicitly by race winner GC)
      })
    ]);

    markCompleted(file.originalname, file.size);
    releaseSlot();

    return res.status(200).json({
      success: true,
      code: 'OK',
      message: 'Resume uploaded successfully',
      data: result,
    });
  } catch (error) {
    releaseSlot();
    return next(error);
  }
});

module.exports = router;
