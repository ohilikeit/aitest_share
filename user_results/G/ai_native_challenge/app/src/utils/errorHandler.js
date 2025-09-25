const { ERROR_CODES } = require('../constants/errorCodes');

function errorHandler(err, req, res, next) {
    console.error('Error occurred:', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        timestamp: new Date().toISOString()
    });

    // Multer 에러 처리 - 상수 활용
    if (err.code === 'LIMIT_FILE_SIZE') {
        const errorInfo = ERROR_CODES.FILE_TOO_LARGE;
        return res.status(errorInfo.statusCode).send(errorInfo.message);
    }
    
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        const errorInfo = ERROR_CODES.INVALID_FILE_TYPE;
        return res.status(errorInfo.statusCode).send(errorInfo.message);
    }

    // 기존 에러 타입별 처리 - 상수 활용
    let errorInfo = ERROR_CODES.INTERNAL_SERVER_ERROR;

    if (err.name === 'ValidationError') {
        errorInfo = ERROR_CODES.VALIDATION_ERROR;ㅌ
    } else if (err.name === 'TimeoutError') {
        errorInfo = ERROR_CODES.REQUEST_TIMEOUT;
    } else if (err.name === 'NetworkError') {
        errorInfo = ERROR_CODES.SERVICE_UNAVAILABLE;
    } else if (err.statusCode) {
        // 커스텀 상태 코드가 있는 경우
        errorInfo = {
            statusCode: err.statusCode,
            message: err.message || ERROR_CODES.INTERNAL_SERVER_ERROR.message
        };
    }

    // 개발 환경에서는 HTML 응답, 운영 환경에서는 간단한 메시지
    if (process.env.NODE_ENV === 'development') {
        return res.status(errorInfo.statusCode).send(`<h1>Error ${errorInfo.statusCode}: ${errorInfo.message}</h1><p>Something went wrong!</p>`);
    } else {
        return res.status(errorInfo.statusCode).send(errorInfo.message);
    }
}

module.exports = errorHandler;
