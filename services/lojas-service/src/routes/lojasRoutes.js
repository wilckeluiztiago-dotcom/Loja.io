const express = require('express');
const lojasController = require('../controllers/lojasController');

const router = express.Router();

router.get('/', lojasController.listarLojas);
router.get('/:id', lojasController.obterLoja);
router.post('/', lojasController.criarLoja);
router.put('/:id', lojasController.atualizarLoja);
router.get('/:id/estoque', lojasController.obterEstoqueLoja);
router.get('/:id/metricas', lojasController.obterMetricas);

module.exports = router;
