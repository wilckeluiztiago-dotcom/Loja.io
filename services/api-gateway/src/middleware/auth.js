const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'seu_jwt_secret_super_seguro_2024';

/**
 * Middleware para autenticar requisições via JWT
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({
            erro: 'Token de autenticação não fornecido',
            mensagem: 'Por favor, faça login para acessar este recurso'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            console.error('Erro na verificação do token:', err.message);
            return res.status(403).json({
                erro: 'Token inválido ou expirado',
                mensagem: 'Por favor, faça login novamente'
            });
        }

        // Adiciona informações do usuário à requisição
        req.user = user;
        next();
    });
}

/**
 * Middleware para verificar permissões específicas
 */
function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ erro: 'Não autenticado' });
        }

        const userRole = req.user.tipo_usuario;

        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                erro: 'Acesso negado',
                mensagem: `Esta ação requer permissões de: ${allowedRoles.join(', ')}`
            });
        }

        next();
    };
}

module.exports = {
    authenticateToken,
    requireRole
};
