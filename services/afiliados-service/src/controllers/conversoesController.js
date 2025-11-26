const db = require('../config/database');

/**
 * Registrar conversão de afiliado
 */
async function registrarConversao(req, res) {
    try {
        const { codigo_afiliado, cliente_id, pedido_id, valor_pedido } = req.body;

        // Buscar afiliado pelo código
        const afiliado = await db.query(
            'SELECT * FROM afiliados WHERE codigo_afiliado = $1 AND ativo = true',
            [codigo_afiliado]
        );

        if (afiliado.rows.length === 0) {
            return res.status(404).json({ erro: 'Código de afiliado inválido' });
        }

        // Calcular comissão
        const taxaComissao = afiliado.rows[0].taxa_comissao;
        const comissao = (valor_pedido * taxaComissao) / 100;

        const resultado = await db.query(
            `INSERT INTO afiliados_conversoes (
        afiliado_id, cliente_id, pedido_id,
        valor_pedido, comissao, taxa_comissao
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
            [afiliado.rows[0].id, cliente_id, pedido_id, valor_pedido, comissao, taxaComissao]
        );

        res.status(201).json({
            mensagem: 'Conversão registrada com sucesso',
            conversao: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao registrar conversão:', err);

        if (err.code === '23505') {
            return res.status(409).json({ erro: 'Conversão já registrada para este pedido' });
        }

        res.status(500).json({ erro: 'Erro ao registrar conversão' });
    }
}

/**
 * Listar todas as conversões (admin)
 */
async function listarConversoes(req, res) {
    try {
        const { afiliado_id, pago, limite = 100, pagina = 1 } = req.query;

        let query = `
      SELECT 
        ac.*,
        a.nome as afiliado_nome,
        a.codigo_afiliado,
        c.nome as cliente_nome,
        p.numero_pedido
      FROM afiliados_conversoes ac
      LEFT JOIN afiliados a ON ac.afiliado_id = a.id
      LEFT JOIN clientes c ON ac.cliente_id = c.id
      LEFT JOIN pedidos p ON ac.pedido_id = p.id
      WHERE 1=1
    `;

        const params = [];
        let paramIndex = 1;

        if (afiliado_id) {
            query += ` AND ac.afiliado_id = $${paramIndex}`;
            params.push(afiliado_id);
            paramIndex++;
        }

        if (pago !== undefined) {
            query += ` AND ac.pago = $${paramIndex}`;
            params.push(pago === 'true');
            paramIndex++;
        }

        query += ` ORDER BY ac.data_conversao DESC`;

        const offset = (pagina - 1) * limite;
        query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        params.push(limite, offset);

        const resultado = await db.query(query, params);

        res.json({ conversoes: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar conversões:', err);
        res.status(500).json({ erro: 'Erro ao buscar conversões' });
    }
}

/**
 * Processar pagamento de comissões (admin)
 */
async function processarComissoes(req, res) {
    try {
        const { afiliado_id, conversoes_ids } = req.body;

        let query = `
      UPDATE afiliados_conversoes 
      SET pago = true, 
          data_pagamento = CURRENT_TIMESTAMP
      WHERE pago = false
    `;

        const params = [];
        let paramIndex = 1;

        if (afiliado_id) {
            query += ` AND afiliado_id = $${paramIndex}`;
            params.push(afiliado_id);
            paramIndex++;
        }

        if (conversoes_ids && conversoes_ids.length > 0) {
            query += ` AND id = ANY($${paramIndex}::uuid[])`;
            params.push(conversoes_ids);
            paramIndex++;
        }

        query += ' RETURNING *';

        const resultado = await db.query(query, params);

        // Calcular total pago
        const totalPago = resultado.rows.reduce((sum, conv) => sum + parseFloat(conv.comissao), 0);

        res.json({
            mensagem: 'Comissões processadas com sucesso',
            conversoes_pagas: resultado.rows.length,
            total_pago: totalPago.toFixed(2),
            conversoes: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao processar comissões:', err);
        res.status(500).json({ erro: 'Erro ao processar comissões' });
    }
}

module.exports = {
    registrarConversao,
    listarConversoes,
    processarComissoes
};
