// 에러 코드 상수 정의
const ERROR_CODES = {
  // 파일 업로드 관련 에러
  NO_FILE_UPLOADED: {
    code: 'NO_FILE_UPLOADED',
    message: '업로드할 파일이 없습니다.',
    statusCode: 400
  },
  INVALID_FILE_TYPE: {
    code: 'INVALID_FILE_TYPE',
    message: '지원하지 않는 파일 형식입니다. PDF, DOC, DOCX, TXT 파일만 업로드 가능합니다.',
    statusCode: 400
  },
  FILE_TOO_LARGE: {
    code: 'FILE_TOO_LARGE',
    message: '파일 크기가 너무 큽니다. 최대 10MB까지 업로드 가능합니다.',
    statusCode: 413
  },
  DUPLICATE_FILE: {
    code: 'DUPLICATE_FILE',
    message: '이미 처리 중인 파일입니다. 잠시 후 다시 시도해주세요.',
    statusCode: 409
  },
  UPLOAD_PROCESSING_ERROR: {
    code: 'UPLOAD_PROCESSING_ERROR',
    message: '파일 처리 중 오류가 발생했습니다.',
    statusCode: 500
  },
  
  // 서버 관련 에러
  INTERNAL_SERVER_ERROR: {
    code: 'INTERNAL_SERVER_ERROR',
    message: '서버 내부 오류가 발생했습니다.',
    statusCode: 500
  },
  SERVICE_UNAVAILABLE: {
    code: 'SERVICE_UNAVAILABLE',
    message: '서비스가 일시적으로 사용할 수 없습니다.',
    statusCode: 503
  },
  REQUEST_TIMEOUT: {
    code: 'REQUEST_TIMEOUT',
    message: '요청 시간이 초과되었습니다.',
    statusCode: 408
  },
  
  // 유효성 검증 에러
  VALIDATION_ERROR: {
    code: 'VALIDATION_ERROR',
    message: '입력 데이터가 올바르지 않습니다.',
    statusCode: 400
  },
  
  // 리소스 관련 에러
  NOT_FOUND: {
    code: 'NOT_FOUND',
    message: '요청한 리소스를 찾을 수 없습니다.',
    statusCode: 404
  }
};

// 성공 코드 상수 정의
const SUCCESS_CODES = {
  UPLOAD_SUCCESS: {
    code: 'UPLOAD_SUCCESS',
    message: '이력서가 성공적으로 업로드되었습니다.'
  }
};

module.exports = {
  ERROR_CODES,
  SUCCESS_CODES
};
