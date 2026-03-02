const modelModel = require('../models/model.model');

async function train() {
  const result = await modelModel.trainModel();
  return { ok: true, result };
}

async function latest() {
  const model = await modelModel.getLatestTrainedModel();
  return { ok: true, model };
}

module.exports = { train, latest };
