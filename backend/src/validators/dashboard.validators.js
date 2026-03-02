function validateDailyTrendQuery(req, _res, next) {
  const raw = req.query.limit;
  if (raw === undefined) return next();

  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit <= 0 || limit > 3650) {
    const err = new Error('limit must be an integer between 1 and 3650');
    err.statusCode = 400;
    return next(err);
  }

  return next();
}

module.exports = { validateDailyTrendQuery };
