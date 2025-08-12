const config = require('../config');

const requestRecords = {}; // Stores request timestamps for each IP

const rateLimiterService = {
  checkRateLimit: (ip) => {
    const now = Date.now();
    const windowStart = now - config.rateLimit.windowMs;

    if (!requestRecords[ip]) {
      requestRecords[ip] = [];
    }

    // Remove old requests outside the window
    // This part is intentionally inefficient and lacks proper cleanup
    requestRecords[ip] = requestRecords[ip].filter(timestamp => timestamp > windowStart);

    if (requestRecords[ip].length < config.rateLimit.maxRequests) {
      requestRecords[ip].push(now);
      return { allowed: true, remaining: config.rateLimit.maxRequests - requestRecords[ip].length };
    } else {
      return { allowed: false, remaining: 0 };
    }
  },

  // This method is for demonstration/testing and not part of the core problem
  getRequestRecords: () => {
    return requestRecords;
  },
};

module.exports = rateLimiterService;
