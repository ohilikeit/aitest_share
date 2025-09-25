// 환경변수에서 설정값 가져오기 (기본값 제공)
const ALLOWED_EXTENSIONS = (process.env.ALLOWED_FILE_EXTENSIONS || '.pdf,.doc,.docx,.txt').split(',');
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024; // 10MB

// MIME 타입 매핑
const MIME_TYPE_MAP = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain'
};

/**
 * 파일 확장자 유효성 검사
 * @param {string} filename - 파일명
 * @returns {boolean} 유효한 확장자인지 여부
 */
function isValidFileExtension(filename) {
    if (!filename || typeof filename !== 'string') {
        return false;
    }
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return false;
    
    const extension = filename.substring(lastDotIndex).toLowerCase();
    return ALLOWED_EXTENSIONS.includes(extension);
}

/**
 * 파일 크기 유효성 검사
 * @param {number} fileSize - 파일 크기 (바이트)
 * @returns {boolean} 유효한 크기인지 여부
 */
function isValidFileSize(fileSize) {
    if (!fileSize || typeof fileSize !== 'number' || fileSize <= 0) {
        return false;
    }
    return fileSize <= MAX_FILE_SIZE;
}

/**
 * MIME 타입 유효성 검사
 * @param {string} filename - 파일명
 * @param {string} mimeType - MIME 타입
 * @returns {boolean} 유효한 MIME 타입인지 여부
 */
function isValidMimeType(filename, mimeType) {
    if (!filename || !mimeType) {
        return false;
    }
    
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return false;
    
    const extension = filename.substring(lastDotIndex).toLowerCase();
    const expectedMimeType = MIME_TYPE_MAP[extension];
    
    if (!expectedMimeType) {
        return false;
    }
    
    return mimeType === expectedMimeType;
}

/**
 * 종합 파일 유효성 검사
 * @param {Object} file - 파일 객체 (multer에서 제공)
 * @returns {Object} 검증 결과 {isValid: boolean, error: string|null}
 */
function validateFile(file) {
    if (!file) {
        return { isValid: false, error: '파일이 제공되지 않았습니다.' };
    }

    // 파일명 검증
    if (!isValidFileExtension(file.originalname)) {
        return { 
            isValid: false, 
            error: `지원하지 않는 파일 형식입니다. 허용된 형식: ${ALLOWED_EXTENSIONS.join(', ')}` 
        };
    }

    // 파일 크기 검증
    if (!isValidFileSize(file.size)) {
        const maxSizeMB = Math.round(MAX_FILE_SIZE / (1024 * 1024));
        return { 
            isValid: false, 
            error: `파일 크기가 너무 큽니다. 최대 ${maxSizeMB}MB까지 업로드 가능합니다.` 
        };
    }

    // MIME 타입 검증
    if (!isValidMimeType(file.originalname, file.mimetype)) {
        return { 
            isValid: false, 
            error: '파일 형식이 올바르지 않습니다. 파일이 손상되었을 수 있습니다.' 
        };
    }

    return { isValid: true, error: null };
}

/**
 * 현재 설정된 최대 파일 크기 반환 (바이트)
 * @returns {number} 최대 파일 크기
 */
function getMaxFileSize() {
    return MAX_FILE_SIZE;
}

/**
 * 현재 허용된 파일 확장자 목록 반환
 * @returns {Array<string>} 허용된 확장자 목록
 */
function getAllowedExtensions() {
    return [...ALLOWED_EXTENSIONS];
}

module.exports = {
    isValidFileExtension,
    isValidFileSize,
    isValidMimeType,
    validateFile,
    getMaxFileSize,
    getAllowedExtensions
};