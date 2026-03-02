const dataModel = require('../models/data.model');

async function loadData(payload) {
  const loaded = await dataModel.importAllData(payload || {});
  return { ok: true, loaded };
}

module.exports = { loadData };
