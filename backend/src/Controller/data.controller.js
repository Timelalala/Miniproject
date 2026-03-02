const dataService = require('../Services/data.service');

async function loadData(req, res) {
  const data = await dataService.loadData(req.body || {});
  res.json(data);
}

module.exports = { loadData };
