const express = require('express');
const dashboardRoutes = require('./dashboard.routes');
const dataRoutes = require('./data.routes');
const modelRoutes = require('./model.routes');

const router = express.Router();

router.use(dashboardRoutes);
router.use(dataRoutes);
router.use(modelRoutes);

module.exports = router;
