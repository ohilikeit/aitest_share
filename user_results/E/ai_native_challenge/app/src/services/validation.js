const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt'];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB 제한

function isValidFileExtension(filename) {
    if (!filename || typeof filename !== 'string') {
        return false;
    }
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return false;
    
    const extension = filename.substring(lastDotIndex);
    return ALLOWED_EXTENSIONS.includes(extension);
}

// 파일 크기 검증 함수 추가 (인메모리 처리)
function isValidFileSize(fileSize) {
    if (!fileSize || typeof fileSize !== 'number') {
        return false;
    }
    return fileSize > 0 && fileSize <= MAX_FILE_SIZE;
}

// 파일명 검증 함수 추가 (보안 강화)
function isValidFileName(filename) {
    if (!filename || typeof filename !== 'string') {
        return false;
    }
    
    // 파일명 길이 제한
    if (filename.length > 255) {
        return false;
    }
    
    // 위험한 문자 제한
    const dangerousChars = /[<>:"/\\|?*\x00-\x1f]/;
    if (dangerousChars.test(filename)) {
        return false;
    }
    
    return true;
}

module.exports = {
    isValidFileExtension,
    isValidFileSize, // 새로 추가된 함수
    isValidFileName  // 새로 추가된 함수
};
