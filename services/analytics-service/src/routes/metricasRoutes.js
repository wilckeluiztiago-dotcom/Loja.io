const express = require('express');
const metricasController = require('../controllers/metricasController');

const router = express.Router();

router.post('/coletar', metricasController.coletarMetricas);
router.get('/conversao', metricasController.obterTaxaConversao);
router.get('/ltv', metricasController.obterLTV);

module.exports = router;
