const { getDb } = require('../db');

async function getHealthStats() {
  const db = await getDb();
  return db.get('SELECT COUNT(*) AS count FROM accidents');
}

async function getOverviewStats() {
  const db = await getDb();
  const [
    total,
    topProvinces,
    vehicleBreakdown,
    dateRange,
  ] = await Promise.all([
    db.get('SELECT COUNT(*) AS totalAccidents, AVG(age) AS avgAge FROM accidents'),
    db.all(`
      SELECT province, COUNT(*) AS count
      FROM accidents
      WHERE province IS NOT NULL AND province <> ''
      GROUP BY province
      ORDER BY count DESC
      LIMIT 10
    `),
    db.all(`
      SELECT vehicle, COUNT(*) AS count
      FROM accidents
      WHERE vehicle IS NOT NULL AND vehicle <> ''
      GROUP BY vehicle
      ORDER BY count DESC
      LIMIT 10
    `),
    db.get('SELECT MIN(dead_date) AS minDate, MAX(dead_date) AS maxDate FROM accidents'),
  ]);

  return { total, topProvinces, vehicleBreakdown, dateRange };
}

async function getDailyTrend(limit) {
  const db = await getDb();
  const rows = await db.all(
    `SELECT date, accident_count, avg_age, male_count, female_count
     FROM daily_summary
     ORDER BY date DESC
     LIMIT ?`,
    limit
  );
  return rows.reverse();
}

module.exports = { getHealthStats, getOverviewStats, getDailyTrend };
