const { trainAndPersistModel, getLatestModel } = require('../model');

async function trainModel() {
  return trainAndPersistModel();
}

async function getLatestTrainedModel() {
  return getLatestModel();
}

module.exports = { trainModel, getLatestTrainedModel };
