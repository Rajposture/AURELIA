export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "API endpoint not found." });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === "ValidationError") {
    const fieldErrors = {};
    Object.entries(err.errors || {}).forEach(([k, v]) => {
      fieldErrors[k] = v.message;
    });
    return res.status(400).json({
      error: "Validation failed.",
      fieldErrors
    });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON payload." });
  }

  const status = err?.status || 500;
  if (status >= 500) {
    console.error("[api:error]", err);
  }
  return res.status(status).json({
    error: status >= 500 ? "Internal server error." : err.message
  });
}
