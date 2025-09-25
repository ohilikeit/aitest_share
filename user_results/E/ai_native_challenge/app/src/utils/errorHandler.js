function errorHandler(err, req, res, next) {
    console.error('Error occurred:', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        timestamp: new Date().toISOString()
    });

    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let code = 'INTERNAL_ERROR';

    // 에러 타입별 처리 (일관된 응답 형식)
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation failed';
        code = 'VALIDATION_ERROR';
    } else if (err.name === 'TimeoutError') {
        statusCode = 408;
        message = 'Request timeout';
        code = 'TIMEOUT_ERROR';
    } else if (err.name === 'NetworkError') {
        statusCode = 503;
        message = 'Service unavailable';
        code = 'SERVICE_UNAVAILABLE';
    } else if (err.message === 'Invalid file type') {
        statusCode = 400;
        message = 'Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.';
        code = 'INVALID_FILE_TYPE';
    } else if (err.code === 'LIMIT_FILE_SIZE') {
        statusCode = 413;
        message = 'File too large. Maximum file size is 20MB.';
        code = 'FILE_TOO_LARGE';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
        statusCode = 400;
        message = 'Too many files. Only one file is allowed per request.';
        code = 'TOO_MANY_FILES';
    }

    // 일관된 JSON 응답 형식 (개발/운영 환경 구분 없이)
    return res.status(statusCode).json({
        status: 'error',
        message: message,
        code: code,
        timestamp: new Date().toISOString(),
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
}

module.exports = errorHandler;
