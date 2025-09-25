const express = require('express');
const multer = require('multer');
const { validateFile, getMaxFileSize } = require('../services/validation');
const { isDuplicate } = require('../utils/duplicateCheck');
const { ERROR_CODES, SUCCESS_CODES } = require('../constants/errorCodes');
const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: getMaxFileSize(), // validation.js에서 파일 크기 제한 가져오기
    files: parseInt(process.env.MAX_FILE_COUNT) || 1 // 한 번에 업로드할 수 있는 파일 수 (기본값: 1개)
  },
  fileFilter: (req, file, cb) => {
    // 기본적인 확장자 검증만 Multer 레벨에서 수행
    const validation = validateFile({ originalname: file.originalname, size: 0, mimetype: file.mimetype });
    if (validation.isValid) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE'), false);
    }
  }
});

router.post('/resume', upload.single('resume'), async (req, res) => {
  if (!req.file) {
    const errorInfo = ERROR_CODES.NO_FILE_UPLOADED;
    return res.status(errorInfo.statusCode).send(errorInfo.message);
  }

  const file = req.file;

  // 종합 파일 유효성 검사
  const validation = validateFile(file);
  if (!validation.isValid) {
    // 파일 크기 초과 에러인 경우 413 상태 코드 사용
    if (validation.error.includes('크기가 너무 큽니다')) {
      return res.status(413).send(validation.error);
    }
    // 기타 유효성 검사 실패
    return res.status(400).send(validation.error);
  }

  // 중복 파일 체크
  if (isDuplicate(file.originalname, file.size)) {
    const errorInfo = ERROR_CODES.DUPLICATE_FILE;
    return res.status(errorInfo.statusCode).send(errorInfo.message);
  }

  try {
    // 파일 처리 시뮬레이션 (환경변수에서 처리 시간 가져오기)
    const processingTime = parseInt(process.env.UPLOAD_PROCESSING_TIME) || 1000;
    await new Promise(resolve => setTimeout(resolve, processingTime));

    const successInfo = SUCCESS_CODES.UPLOAD_SUCCESS;
    res.status(200).json({
      message: successInfo.message,
      filename: file.originalname,
      size: file.size,
      mimetype: file.mimetype
    });
  } catch (error) {
    console.error('Error processing resume upload:', error);
    const errorInfo = ERROR_CODES.UPLOAD_PROCESSING_ERROR;
    res.status(errorInfo.statusCode).send(errorInfo.message);
  }
});

module.exports = router;