const express = require('express');
const controller = require('../Controller/dashboard.controller');
const { asyncHandler } = require('../middlewares/asyncHandler');
const { validateDailyTrendQuery } = require('../validators/dashboard.validators');

const router = express.Router();

router.get('/health', asyncHandler(controller.health));
router.get('/overview', asyncHandler(controller.overview));
router.get('/daily-trend', validateDailyTrendQuery, asyncHandler(controller.dailyTrend));

module.exports = router;
