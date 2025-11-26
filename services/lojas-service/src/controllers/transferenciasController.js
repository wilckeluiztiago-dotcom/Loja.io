const db = require('../config/database');

async function criarTransferencia(req, res) {
    try {
        const {
            loja_origem_id, loja_destino_id,
            produto_id, tamanho, cor, quantidade,
            observacoes
        } = req.body;

        if (loja_origem_id === loja_destino_id) {
            return res.status(400).json({ erro: 'Loja de origem e destino devem ser diferentes' });
        }

        // Verificar disponibilidade na loja origem
        const estoqueOrigem = await db.query(
            `SELECT id FROM estoque
       WHERE loja_id = $1 
         AND produto_id = $2
         AND tamanho = $3
         AND cor = $4
         AND status = 'disponivel'
       LIMIT $5`,
            [loja_origem_id, produto_id, tamanho, cor, quantidade]
        );

        if (estoqueOrigem.rows.length < quantidade) {
            return res.status(409).json({ erro: 'Estoque insuficiente na loja de origem' });
        }

        // Criar registro de transferência
        const resultado = await db.query(
            `INSERT INTO transferencias_estoque (
        loja_origem_id, loja_destino_id, produto_id,
        tamanho, cor, quantidade, observacoes, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pendente')
      RETURNING *`,
            [loja_origem_id, loja_destino_id, produto_id, tamanho, cor, quantidade, observacoes]
        );

        // Atualizar status dos itens de estoque para 'em_transferencia'
        const itensIds = estoqueOrigem.rows.slice(0, quantidade).map(item => item.id);
        await db.query(
            `UPDATE estoque SET status = 'em_transferencia' WHERE id = ANY($1::uuid[])`,
            [itensIds]
        );

        res.status(201).json({
            mensagem: 'Transferência criada com sucesso',
            transferencia: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar transferência:', err);
        res.status(500).json({ erro: 'Erro ao criar transferência' });
    }
}

async function listarTransferencias(req, res) {
    try {
        const { loja_id, status } = req.query;

        let query = `
      SELECT 
        t.*,
        lo.nome as loja_origem_nome,
        ld.nome as loja_destino_nome,
        p.nome as produto_nome
      FROM transferencias_estoque t
      LEFT JOIN lojas lo ON t.loja_origem_id = lo.id
      LEFT JOIN lojas ld ON t.loja_destino_id = ld.id
      LEFT JOIN produtos p ON t.produto_id = p.id
      WHERE 1=1
    `;

        const params = [];
        let paramIndex = 1;

        if (loja_id) {
            query += ` AND (t.loja_origem_id = $${paramIndex} OR t.loja_destino_id = $${paramIndex})`;
            params.push(loja_id);
            paramIndex++;
        }

        if (status) {
            query += ` AND t.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        query += ' ORDER BY t.created_at DESC';

        const resultado = await db.query(query, params);

        res.json({ transferencias: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar transferências:', err);
        res.status(500).json({ erro: 'Erro ao buscar transferências' });
    }
}

async function confirmarTransferencia(req, res) {
    try {
        const { id } = req.params;

        // Buscar transferência
        const transferencia = await db.query(
            'SELECT * FROM transferencias_estoque WHERE id = $1 AND status = \'pendente\'',
            [id]
        );

        if (transferencia.rows.length === 0) {
            return res.status(404).json({ erro: 'Transferência não encontrada ou já confirmada' });
        }

        const { loja_destino_id, produto_id, tamanho, cor, quantidade } = transferencia.rows[0];

        await db.query('BEGIN');

        try {
            // Atualizar itens de estoque para a nova loja
            await db.query(
                `UPDATE estoque
         SET loja_id = $1, status = 'disponivel'
         WHERE produto_id = $2
           AND tamanho = $3
           AND cor = $4
           AND status = 'em_transferencia'
         LIMIT $5`,
                [loja_destino_id, produto_id, tamanho, cor, quantidade]
            );

            // Atualizar status da transferência
            const resultado = await db.query(
                `UPDATE transferencias_estoque
         SET status = 'confirmada',
             data_confirmacao = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
                [id]
            );

            await db.query('COMMIT');

            res.json({
                mensagem: 'Transferência confirmada com sucesso',
                transferencia: resultado.rows[0]
            });

        } catch (err) {
            await db.query('ROLLBACK');
            throw err;
        }

    } catch (err) {
        console.error('Erro ao confirmar transferência:', err);
        res.status(500).json({ erro: 'Erro ao confirmar transferência' });
    }
}

module.exports = {
    criarTransferencia,
    listarTransferencias,
    confirmarTransferencia
};
