// apps/api/src/middleware/errorHandler.js
export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  console.error(err);
  if (err.type?.startsWith('Stripe')) {
    return res.status(err.statusCode || 400).json({ error: err.message, code: err.code });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Already exists' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Server error' });
}
