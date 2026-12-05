import type { ErrorRequestHandler, RequestHandler } from 'express';

/** Every error response has the same shape: { error: <code>, message: <text> }. */
export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: 'not_found', message: `No route for ${req.method} ${req.path}` });
};

// Express recognises an error handler by its 4 parameters, so `_next` must stay.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (res.headersSent) return _next(err);

  // Errors from express.json() carry a status, e.g. 400 (bad JSON) or 413 (body too large).
  const status: number = typeof err?.status === 'number' ? err.status : 500;

  if (status >= 500) {
    console.error(err);
    res.status(status).json({ error: 'internal_error', message: 'Something went wrong' });
    return;
  }
  res.status(status).json({ error: 'bad_request', message: String(err?.message ?? 'Bad request') });
};
