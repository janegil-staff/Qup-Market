// apps/api/src/middleware/errorHandler.js
export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'Each image can be at most 10 MB',
      LIMIT_FILE_COUNT: 'Too many images',
      LIMIT_UNEXPECTED_FILE: 'Too many images, or wrong field name (use "images")',
    };
    return res.status(400).json({ error: messages[err.code] || err.message });
  }
  if (err.type?.startsWith('Stripe')) {
    return res.status(err.statusCode || 400).json({ error: err.message, code: err.code });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Already exists' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid id' });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Server error' });
}
