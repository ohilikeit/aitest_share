const CODE_TO_STATUS = {
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    PAYLOAD_TOO_LARGE: 413,
    TOO_MANY_REQUESTS: 429,
    REQUEST_TIMEOUT: 408,
    SERVICE_UNAVAILABLE: 503,
    INTERNAL_ERROR: 500,
    INVALID_FILE: 400,
};

function mapErrorToHttp(err) {
    if (err.httpStatus) return err.httpStatus;
    if (err.code && CODE_TO_STATUS[err.code]) return CODE_TO_STATUS[err.code];
    if (err.code === 'LIMIT_FILE_SIZE') return 413;
    if (err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') return 413;
    if (err.name === 'ValidationError') return 400;
    if (err.name === 'TimeoutError') return 408;
    if (err.name === 'NetworkError') return 503;
    return 500;
}

function errorHandler(err, req, res, next) {
    const httpStatus = mapErrorToHttp(err);
    const response = {
        success: false,
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || 'Internal Server Error',
    };

    if (process.env.NODE_ENV === 'development') {
        response.stack = err.stack;
    }

    res.status(httpStatus).json(response);
}

module.exports = {
    errorHandler,
    CODE_TO_STATUS,
    mapErrorToHttp,
};
