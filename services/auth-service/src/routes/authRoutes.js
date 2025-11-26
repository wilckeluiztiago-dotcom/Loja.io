const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

// Registro de novo usuário
router.post('/registro', authController.registro);

// Login
router.post('/login', authController.login);

// Validar token
router.get('/validar', authController.validarToken);

// Refresh token
router.post('/refresh', authController.refreshToken);

// Logout
router.post('/logout', authController.logout);

// Esqueci minha senha
router.post('/esqueci-senha', authController.esqueciSenha);

// Resetar senha
router.post('/resetar-senha', authController.resetarSenha);

module.exports = router;
