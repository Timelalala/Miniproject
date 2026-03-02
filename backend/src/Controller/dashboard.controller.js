const dashboardService = require('../Services/dashboard.service');

async function health(_req, res) {
  const data = await dashboardService.getHealth();
  res.json(data);
}

async function overview(_req, res) {
  const data = await dashboardService.getOverview();
  res.json(data);
}

async function dailyTrend(req, res) {
  const limit = Number(req.query.limit || 60);
  const data = await dashboardService.getDailyTrend(limit);
  res.json(data);
}

module.exports = { health, overview, dailyTrend };
