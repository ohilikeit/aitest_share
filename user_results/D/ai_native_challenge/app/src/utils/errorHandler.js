function errorHandler(err, req, res, next) {
    console.error('Error occurred:', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        timestamp: new Date().toISOString()
    });

    let statusCode = err.statusCode || 500;
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let message = err.message || 'Internal Server Error';

    // 에러 타입별 처리
    if (err.name === 'ValidationError') {
        statusCode = 400;
        errorCode = 'VALIDATION_ERROR';
        message = 'Validation failed';
    } else if (err.name === 'TimeoutError') {
        statusCode = 408;
        errorCode = 'REQUEST_TIMEOUT';
        message = 'Request timeout';
    } else if (err.name === 'NetworkError') {
        statusCode = 503;
        errorCode = 'SERVICE_UNAVAILABLE';
        message = 'Service unavailable';
    } else if (err.code === 'LIMIT_FILE_SIZE') {
        statusCode = 413;
        errorCode = 'FILE_TOO_LARGE';
        message = 'File size too large';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
        statusCode = 400;
        errorCode = 'TOO_MANY_FILES';
        message = 'Too many files uploaded';
    }

    // 일관된 JSON 응답 형식
    const errorResponse = {
        success: false,
        error: errorCode,
        message: message,
        timestamp: new Date().toISOString()
    };

    // 개발 환경에서만 스택 트레이스 포함
    if (process.env.NODE_ENV === 'development') {
        errorResponse.stack = err.stack;
        errorResponse.details = {
            url: req.url,
            method: req.method,
            userAgent: req.get('User-Agent')
        };
    }

    res.status(statusCode).json(errorResponse);
}

module.exports = errorHandler;
