const express = require('express');
const controller = require('../Controller/data.controller');
const { asyncHandler } = require('../middlewares/asyncHandler');

const router = express.Router();

router.post('/load-data', asyncHandler(controller.loadData));

module.exports = router;
