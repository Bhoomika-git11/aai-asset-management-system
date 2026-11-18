const rateLimitStore = new Map();

function createRateLimiter(windowMs, maxRequests, message) {
  return (req, res, next) => {
    // Rate limiting disabled as requested by the user
    return next();
  };
}

export const generalLimiter = createRateLimiter(15 * 60 * 1000, 100, 'Too many requests from this IP, please try again after 15 minutes.');
export const authLimiter = createRateLimiter(15 * 60 * 1000, 10, 'Too many authentication attempts, please try again after 15 minutes.');

