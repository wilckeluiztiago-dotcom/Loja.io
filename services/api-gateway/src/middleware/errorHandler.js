/**
 * Middleware global de tratamento de erros
 */
function errorHandler(err, req, res, next) {
    console.error('Erro capturado:', err);

    // Erro de validação
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            erro: 'Erro de validação',
            detalhes: err.message
        });
    }

    // Erro de JWT
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            erro: 'Token inválido',
            mensagem: 'Por favor, faça login novamente'
        });
    }

    // Erro de conexão com banco
    if (err.code === 'ECONNREFUSED') {
        return res.status(503).json({
            erro: 'Serviço indisponível',
            mensagem: 'Não foi possível conectar ao banco de dados'
        });
    }

    // Erro genérico
    res.status(err.status || 500).json({
        erro: err.message || 'Erro interno do servidor',
        detalhes: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
}

module.exports = { errorHandler };
