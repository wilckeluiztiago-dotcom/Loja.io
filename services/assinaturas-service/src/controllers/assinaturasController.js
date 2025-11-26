const db = require('../config/database');

/**
 * Listar assinaturas do cliente
 */
async function listarAssinaturas(req, res) {
    try {
        const { cliente_id } = req.query;

        let query = `
      SELECT 
        a.*,
        p.nome as plano_nome,
        p.preco_mensal,
        c.nome as cliente_nome,
        c.email as cliente_email
      FROM assinaturas a
      LEFT JOIN planos_assinatura p ON a.plano_id = p.id
      LEFT JOIN clientes c ON a.cliente_id = c.id
    `;

        const params = [];
        if (cliente_id) {
            query += ' WHERE a.cliente_id = $1';
            params.push(cliente_id);
        }

        query += ' ORDER BY a.created_at DESC';

        const resultado = await db.query(query, params);

        res.json({ assinaturas: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar assinaturas:', err);
        res.status(500).json({ erro: 'Erro ao buscar assinaturas' });
    }
}

/**
 * Criar nova assinatura
 */
async function criarAssinatura(req, res) {
    try {
        const {
            cliente_id,
            plano_id,
            metodo_pagamento,
            data_inicio = new Date()
        } = req.body;

        // Verificar se o plano existe e está ativo
        const plano = await db.query(
            'SELECT * FROM planos_assinatura WHERE id = $1 AND ativo = true',
            [plano_id]
        );

        if (plano.rows.length === 0) {
            return res.status(404).json({ erro: 'Plano não encontrado ou inativo' });
        }

        // Verificar se cliente já tem assinatura ativa
        const assinaturaExistente = await db.query(
            `SELECT id FROM assinaturas 
       WHERE cliente_id = $1 AND status IN ('ativa', 'trial')`,
            [cliente_id]
        );

        if (assinaturaExistente.rows.length > 0) {
            return res.status(409).json({ erro: 'Cliente já possui assinatura ativa' });
        }

        // Calcular próxima data de cobrança (30 dias)
        const proximaCobranca = new Date(data_inicio);
        proximaCobranca.setDate(proximaCobranca.getDate() + 30);

        const resultado = await db.query(
            `INSERT INTO assinaturas (
        cliente_id, plano_id, status, data_inicio,
        proxima_cobranca, metodo_pagamento, valor_mensal
      ) VALUES ($1, $2, 'ativa', $3, $4, $5, $6)
      RETURNING *`,
            [cliente_id, plano_id, data_inicio, proximaCobranca,
                metodo_pagamento, plano.rows[0].preco_mensal]
        );

        res.status(201).json({
            mensagem: 'Assinatura criada com sucesso',
            assinatura: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar assinatura:', err);
        res.status(500).json({ erro: 'Erro ao criar assinatura' });
    }
}

/**
 * Cancelar assinatura
 */
async function cancelarAssinatura(req, res) {
    try {
        const { id } = req.params;
        const { motivo_cancelamento } = req.body;

        const resultado = await db.query(
            `UPDATE assinaturas 
       SET status = 'cancelada',
           data_cancelamento = CURRENT_TIMESTAMP,
           motivo_cancelamento = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND status IN ('ativa', 'pausada')
       RETURNING *`,
            [motivo_cancelamento, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Assinatura não encontrada ou já cancelada' });
        }

        res.json({
            mensagem: 'Assinatura cancelada com sucesso',
            assinatura: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao cancelar assinatura:', err);
        res.status(500).json({ erro: 'Erro ao cancelar assinatura' });
    }
}

/**
 * Pausar assinatura
 */
async function pausarAssinatura(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            `UPDATE assinaturas 
       SET status = 'pausada',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'ativa'
       RETURNING *`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Assinatura não encontrada ou não está ativa' });
        }

        res.json({
            mensagem: 'Assinatura pausada com sucesso',
            assinatura: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao pausar assinatura:', err);
        res.status(500).json({ erro: 'Erro ao pausar assinatura' });
    }
}

/**
 * Reativar assinatura pausada
 */
async function reativarAssinatura(req, res) {
    try {
        const { id } = req.params;

        // Recalcular próxima cobrança
        const proximaCobranca = new Date();
        proximaCobranca.setDate(proximaCobranca.getDate() + 30);

        const resultado = await db.query(
            `UPDATE assinaturas 
       SET status = 'ativa',
           proxima_cobranca = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND status = 'pausada'
       RETURNING *`,
            [proximaCobranca, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Assinatura não encontrada ou não está pausada' });
        }

        res.json({
            mensagem: 'Assinatura reativada com sucesso',
            assinatura: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao reativar assinatura:', err);
        res.status(500).json({ erro: 'Erro ao reativar assinatura' });
    }
}

/**
 * Processar renovações pendentes (executar via cron)
 */
async function processarRenovacoes(req, res) {
    try {
        const hoje = new Date();

        // Buscar assinaturas com renovação pendente
        const assinaturasPendentes = await db.query(
            `SELECT a.*, p.preco_mensal
       FROM assinaturas a
       JOIN planos_assinatura p ON a.plano_id = p.id
       WHERE a.status = 'ativa' 
         AND a.proxima_cobranca <= $1`,
            [hoje]
        );

        const renovadas = [];
        const falhas = [];

        for (const assinatura of assinaturasPendentes.rows) {
            try {
                // Atualizar próxima cobrança (+ 30 dias)
                const novaProximaCobranca = new Date(assinatura.proxima_cobranca);
                novaProximaCobranca.setDate(novaProximaCobranca.getDate() + 30);

                await db.query(
                    `UPDATE assinaturas 
           SET proxima_cobranca = $1,
               ciclos_pagos = ciclos_pagos + 1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
                    [novaProximaCobranca, assinatura.id]
                );

                renovadas.push(assinatura.id);

                // Aqui você poderia integrar com um gateway de pagamento real
                // para processar a cobrança

            } catch (err) {
                console.error(`Erro ao renovar assinatura ${assinatura.id}:`, err);
                falhas.push({ assinatura_id: assinatura.id, erro: err.message });
            }
        }

        res.json({
            mensagem: 'Processamento de renovações concluído',
            renovadas: renovadas.length,
            falhas: falhas.length,
            detalhes: { renovadas, falhas }
        });

    } catch (err) {
        console.error('Erro ao processar renovações:', err);
        res.status(500).json({ erro: 'Erro ao processar renovações' });
    }
}

module.exports = {
    listarAssinaturas,
    criarAssinatura,
    cancelarAssinatura,
    pausarAssinatura,
    reativarAssinatura,
    processarRenovacoes
};
