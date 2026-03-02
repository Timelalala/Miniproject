const { trainAndPersistModel, getLatestModel, getLatestPrediction } = require('../model');

async function trainModel() {
  return trainAndPersistModel();
}

async function getLatestTrainedModel() {
  return getLatestModel();
}

async function getPrediction() {
  return getLatestPrediction();
}

module.exports = { trainModel, getLatestTrainedModel, getPrediction };
