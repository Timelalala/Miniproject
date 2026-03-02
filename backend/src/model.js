const dayjs = require('dayjs');
const { getDb } = require('./db');

function trainLinearRegression(X, y, { epochs = 5000, lr = 0.001 } = {}) {
  const n = X.length;
  const f = X[0].length;
  const w = new Array(f).fill(0);
  let b = 0;

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const gradW = new Array(f).fill(0);
    let gradB = 0;

    for (let i = 0; i < n; i += 1) {
      let pred = b;
      for (let j = 0; j < f; j += 1) pred += w[j] * X[i][j];
      const err = pred - y[i];
      for (let j = 0; j < f; j += 1) gradW[j] += (2 / n) * err * X[i][j];
      gradB += (2 / n) * err;
    }

    for (let j = 0; j < f; j += 1) w[j] -= lr * gradW[j];
    b -= lr * gradB;
  }

  return { weights: w, bias: b };
}

function evaluate(X, y, model) {
  const preds = X.map((row) => row.reduce((s, v, idx) => s + v * model.weights[idx], model.bias));
  const n = y.length;
  const meanY = y.reduce((s, v) => s + v, 0) / n;

  let mae = 0;
  let mse = 0;
  let sst = 0;
  let ssr = 0;

  for (let i = 0; i < n; i += 1) {
    const err = preds[i] - y[i];
    mae += Math.abs(err);
    mse += err ** 2;
    sst += (y[i] - meanY) ** 2;
    ssr += err ** 2;
  }

  return {
    mae: mae / n,
    rmse: Math.sqrt(mse / n),
    r2: sst === 0 ? 0 : 1 - ssr / sst,
  };
}

async function buildTrainingSet(db) {
  const dailyRows = await db.all('SELECT date, accident_count FROM daily_summary ORDER BY date');
  const weatherRows = await db.all(`
    SELECT substr(date_time,1,10) AS date,
           AVG(temp_c) AS temp,
           AVG(rain_total) AS rain,
           AVG(wind_kmh) AS wind
    FROM weather_hourly
    GROUP BY substr(date_time,1,10)
  `);

  const behaviorByYear = await db.all(`
    SELECT year_be, AVG(percent_value) AS score
    FROM behavior
    WHERE percent_value IS NOT NULL
    GROUP BY year_be
  `);

  const behaviorMap = new Map();
  let globalBehavior = 0.5;

  if (behaviorByYear.length > 0) {
    globalBehavior = behaviorByYear.reduce((s, r) => s + (r.score ?? 0), 0) / behaviorByYear.length;
  }

  for (const row of behaviorByYear) {
    if (row.year_be) behaviorMap.set(row.year_be - 543, row.score ?? globalBehavior);
  }

  const weatherMap = new Map(weatherRows.map((r) => [r.date, r]));
  const weatherFallback = weatherRows.length
    ? {
        temp: weatherRows.reduce((s, r) => s + Number(r.temp ?? 0), 0) / weatherRows.length,
        rain: weatherRows.reduce((s, r) => s + Number(r.rain ?? 0), 0) / weatherRows.length,
        wind: weatherRows.reduce((s, r) => s + Number(r.wind ?? 0), 0) / weatherRows.length,
      }
    : { temp: 0, rain: 0, wind: 0 };
  const X = [];
  const y = [];
  let exactMatchCount = 0;

  for (const row of dailyRows) {
    const w = weatherMap.get(row.date) || weatherFallback;
    if (weatherMap.has(row.date)) exactMatchCount += 1;
    const year = dayjs(row.date).year();
    const behaviorScore = behaviorMap.get(year) ?? globalBehavior;

    X.push([
      Number(w.temp ?? 0),
      Number(w.rain ?? 0),
      Number(w.wind ?? 0),
      Number(behaviorScore ?? 0),
    ]);
    y.push(Number(row.accident_count ?? 0));
  }

  return {
    X,
    y,
    featureNames: ['temp_avg', 'rain_avg', 'wind_kmh_avg', 'behavior_score'],
    trainingInfo: {
      dailyRows: dailyRows.length,
      weatherDays: weatherRows.length,
      exactMatchCount,
      usedWeatherFallback: exactMatchCount < 2,
    },
  };
}

async function trainAndPersistModel() {
  const db = await getDb();
  const { X, y, featureNames, trainingInfo } = await buildTrainingSet(db);

  if (X.length < 2) {
    throw new Error('Not enough matched daily records to train model. Load more weather/daily data first.');
  }

  const model = trainLinearRegression(X, y, { epochs: 6000, lr: 0.0005 });
  const metrics = evaluate(X, y, model);

  await db.run(
    `INSERT INTO model_runs (trained_at, sample_count, bias, weights_json, metrics_json)
     VALUES (?, ?, ?, ?, ?)`,
    new Date().toISOString(),
    X.length,
    model.bias,
    JSON.stringify({ featureNames, weights: model.weights }),
    JSON.stringify(metrics)
  );

  return {
    sampleCount: X.length,
    featureNames,
    bias: model.bias,
    weights: model.weights,
    metrics,
    trainingInfo,
  };
}

async function getLatestModel() {
  const db = await getDb();
  const row = await db.get('SELECT * FROM model_runs ORDER BY id DESC LIMIT 1');
  if (!row) return null;

  const weightsObj = JSON.parse(row.weights_json);
  const metrics = JSON.parse(row.metrics_json);

  return {
    id: row.id,
    trainedAt: row.trained_at,
    sampleCount: row.sample_count,
    bias: row.bias,
    featureNames: weightsObj.featureNames,
    weights: weightsObj.weights,
    metrics,
  };
}

function dotProduct(weights, features) {
  return weights.reduce((sum, w, i) => sum + w * (features[i] ?? 0), 0);
}

async function getLatestPrediction() {
  const db = await getDb();
  const model = await getLatestModel();
  if (!model) return null;

  const latestWeather = await db.get(`
    SELECT substr(date_time,1,10) AS date,
           AVG(temp_c) AS temp,
           AVG(rain_total) AS rain,
           AVG(wind_kmh) AS wind
    FROM weather_hourly
    GROUP BY substr(date_time,1,10)
    ORDER BY date DESC
    LIMIT 1
  `);

  if (!latestWeather) return null;

  const yearAd = dayjs(latestWeather.date).year();
  const behaviorForYear = await db.get(
    'SELECT AVG(percent_value) AS score FROM behavior WHERE year_be = ?',
    yearAd + 543
  );
  const behaviorGlobal = await db.get('SELECT AVG(percent_value) AS score FROM behavior');

  const behaviorScore = Number(behaviorForYear?.score ?? behaviorGlobal?.score ?? 0.5);
  const features = [
    Number(latestWeather.temp ?? 0),
    Number(latestWeather.rain ?? 0),
    Number(latestWeather.wind ?? 0),
    behaviorScore,
  ];

  const rawPrediction = model.bias + dotProduct(model.weights, features);
  const predictedAccidents = Math.max(0, rawPrediction);

  return {
    date: latestWeather.date,
    predictedAccidents,
    featureNames: model.featureNames,
    features,
  };
}

module.exports = { trainAndPersistModel, getLatestModel, getLatestPrediction };
