const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt'];
const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
];

const EXTENSION_TO_MIME = {
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.txt': ['text/plain'],
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB 상한선 (조정 가능)

function getFileExtensionSafe(filename) {
    if (!filename || typeof filename !== 'string') {
        return '';
    }
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return '';
    return filename.substring(lastDotIndex).toLowerCase();
}

function hasDoubleExtension(filename) {
    if (!filename || typeof filename !== 'string') return false;
    const parts = filename.toLowerCase().split('.');
    if (parts.length <= 2) return false;
    const last = parts[parts.length - 1];
    const secondLast = parts[parts.length - 2];
    // 예: resume.pdf.exe 처럼 마지막 확장자가 실행파일 계열이거나 알 수 없는 경우 차단
    const suspicious = ['exe', 'bat', 'cmd', 'sh', 'ps1', 'js'];
    return suspicious.includes(last) && ALLOWED_EXTENSIONS.includes('.' + secondLast);
}

function isValidFileExtension(filename) {
    const extension = getFileExtensionSafe(filename);
    if (!extension) return false;
    return ALLOWED_EXTENSIONS.includes(extension);
}

function isAllowedMimeType(mimetype) {
    if (!mimetype || typeof mimetype !== 'string') return false;
    return ALLOWED_MIME_TYPES.includes(mimetype);
}

function validateUploadMeta(file, options = {}) {
    const { originalname, mimetype, size } = file || {};
    const maxSize = options.maxFileSizeBytes || MAX_FILE_SIZE_BYTES;

    if (!originalname) {
        return { ok: false, code: 'BAD_REQUEST', message: 'Filename is required' };
    }

    if (hasDoubleExtension(originalname)) {
        return { ok: false, code: 'INVALID_FILE', message: 'Suspicious filename (double extension)' };
    }

    if (!isValidFileExtension(originalname)) {
        return { ok: false, code: 'INVALID_FILE', message: 'Invalid file extension' };
    }

    if (!isAllowedMimeType(mimetype)) {
        return { ok: false, code: 'INVALID_FILE', message: 'Invalid MIME type' };
    }

    const ext = getFileExtensionSafe(originalname);
    const allowedForExt = EXTENSION_TO_MIME[ext] || [];
    if (!allowedForExt.includes(mimetype)) {
        return { ok: false, code: 'INVALID_FILE', message: 'MIME does not match file extension' };
    }

    if (typeof size === 'number' && size > maxSize) {
        return { ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'File too large' };
    }

    return { ok: true };
}

module.exports = {
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    EXTENSION_TO_MIME,
    MAX_FILE_SIZE_BYTES,
    getFileExtensionSafe,
    isValidFileExtension,
    isAllowedMimeType,
    validateUploadMeta
};
