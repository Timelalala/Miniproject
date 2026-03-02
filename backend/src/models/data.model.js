const { loadAllData } = require('../dataLoader');

async function importAllData(options) {
  return loadAllData(options || {});
}

module.exports = { importAllData };
