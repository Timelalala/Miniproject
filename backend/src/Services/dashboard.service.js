const dashboardModel = require('../models/dashboard.model');

async function getHealth() {
  const row = await dashboardModel.getHealthStats();
  return { ok: true, accidentRows: row.count };
}

async function getOverview() {
  const data = await dashboardModel.getOverviewStats();
  return {
    ok: true,
    summary: {
      totalAccidents: data.total.totalAccidents,
      avgAge: data.total.avgAge,
      dateRange: data.dateRange,
    },
    topProvinces: data.topProvinces,
    vehicleBreakdown: data.vehicleBreakdown,
  };
}

async function getDailyTrend(limit) {
  const rows = await dashboardModel.getDailyTrend(limit);
  return { ok: true, rows };
}

module.exports = { getHealth, getOverview, getDailyTrend };
