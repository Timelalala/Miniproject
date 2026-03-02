const express = require('express');
const cors = require('cors');
const { getDb } = require('./db');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();
const BASE_PORT = Number(process.env.PORT || 4000);
const MAX_PORT_TRIES = 10;

app.use(cors());
app.use(express.json());

app.get('/api', (_req, res) => {
  res.json({
    ok: true,
    message: 'Accident dashboard API',
    endpoints: [
      'GET /api/health',
      'GET /api/overview',
      'GET /api/daily-trend?limit=90',
      'POST /api/load-data',
      'POST /api/train',
      'GET /api/model/latest',
      'GET /api/model/predict',
    ],
  });
});

app.use('/api', apiRoutes);
app.use(notFound);
app.use(errorHandler);

async function startServer(port, attempt = 0) {
  const server = app.listen(port, async () => {
    await getDb();
    console.log(`Backend running on http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attempt < MAX_PORT_TRIES) {
      const nextPort = port + 1;
      console.warn(`Port ${port} is busy, retrying on ${nextPort}...`);
      startServer(nextPort, attempt + 1);
      return;
    }

    console.error(err);
    process.exit(1);
  });
}

startServer(BASE_PORT);
