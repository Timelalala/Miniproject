const express = require('express');
const controller = require('../Controller/model.controller');
const { asyncHandler } = require('../middlewares/asyncHandler');

const router = express.Router();

router.post('/train', asyncHandler(controller.train));
router.get('/model/latest', asyncHandler(controller.latest));
router.get('/model/predict', asyncHandler(controller.predict));

module.exports = router;
