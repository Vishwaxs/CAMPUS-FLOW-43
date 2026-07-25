'use strict';

/**
 * JSON 404 handler for unmatched routes.
 *
 * Placed after all route registrations so any request that fell through
 * gets a consistent JSON body instead of Express's default HTML page.
 */
function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
}

/**
 * Centralized error handler.
 *
 * Express identifies error-handling middleware by its four-argument
 * signature, so `next` must stay in the parameter list even though it is
 * only used to delegate when the response has already started streaming.
 *
 * Guarantees:
 *  - always responds with JSON (never Express's default HTML error page);
 *  - never leaks internal error messages or stack traces to the client for
 *    5xx errors — those go to the server log only;
 *  - maps malformed JSON request bodies (thrown by `express.json()`) to a
 *    clean 400 instead of a confusing 500.
 */
function errorHandler(err, req, res, next) {
  // If a response is already in flight, defer to Express's built-in handler,
  // which will close the connection.
  if (res.headersSent) {
    return next(err);
  }

  // `express.json()` raises a SyntaxError (tagged `entity.parse.failed`) for
  // malformed request bodies — that's a client mistake, so surface it as 400.
  const isBodyParseError =
    (err && err.type === 'entity.parse.failed') ||
    (err instanceof SyntaxError && 'body' in err);

  const status = isBodyParseError
    ? 400
    : (err && (err.status || err.statusCode)) || 500;

  let message;
  if (isBodyParseError) {
    message = 'Invalid JSON in request body';
  } else if (status < 500 && err && err.message) {
    // 4xx errors are safe to relay — they describe a client-side problem.
    message = err.message;
  } else {
    // Never expose internal failure details to the caller.
    message = 'Internal server error';
  }

  // Full detail stays server-side for debugging.
  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({ error: message });
}

module.exports = { notFoundHandler, errorHandler };
