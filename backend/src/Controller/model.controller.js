const modelService = require('../Services/model.service');

async function train(_req, res) {
  const data = await modelService.train();
  res.json(data);
}

async function latest(_req, res) {
  const data = await modelService.latest();
  res.json(data);
}

async function predict(_req, res) {
  const data = await modelService.predict();
  res.json(data);
}

module.exports = { train, latest, predict };
