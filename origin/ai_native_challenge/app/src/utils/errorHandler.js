function errorHandler(err, req, res, next) {
    console.error(err.stack);

    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';

    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation failed';
    } else if (err.name === 'TimeoutError') {
        statusCode = 408;
        message = 'Request timeout';
    } else if (err.name === 'NetworkError') {
        statusCode = 503;
        message = 'Service unavailable';
    }

    if (process.env.NODE_ENV === 'development') {
        return res.status(statusCode).json({
            status: 'error',
            message: message,
            stack: err.stack
        });
    } else {
        return res.status(statusCode).send(`<h1>Error ${statusCode}: ${message}</h1><p>Something went wrong!</p>`);
    }
}

module.exports = errorHandler;
