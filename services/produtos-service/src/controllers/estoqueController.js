const db = require('../config/database');

/**
 * Listar estoque com filtros
 */
async function listar(req, res) {
    try {
        const { produto_id, loja_id, status, tamanho, cor } = req.query;

        let query = `
      SELECT 
        e.*,
        p.nome as produto_nome,
        p.slug as produto_slug,
        l.nome as loja_nome
      FROM estoque e
      JOIN produtos p ON e.produto_id = p.id
      JOIN lojas l ON e.loja_id = l.id
      WHERE 1=1
    `;

        const params = [];
        let paramIndex = 1;

        if (produto_id) {
            query += ` AND e.produto_id = $${paramIndex}`;
            params.push(produto_id);
            paramIndex++;
        }

        if (loja_id) {
            query += ` AND e.loja_id = $${paramIndex}`;
            params.push(loja_id);
            paramIndex++;
        }

        if (status) {
            query += ` AND e.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (tamanho) {
            query += ` AND e.tamanho = $${paramIndex}`;
            params.push(tamanho);
            paramIndex++;
        }

        if (cor) {
            query += ` AND e.cor = $${paramIndex}`;
            params.push(cor);
            paramIndex++;
        }

        query += ` ORDER BY e.created_at DESC`;

        const resultado = await db.query(query, params);

        res.json(resultado.rows);

    } catch (err) {
        console.error('Erro ao listar estoque:', err);
        res.status(500).json({ erro: 'Erro ao buscar estoque' });
    }
}

/**
 * Adicionar item ao estoque
 */
async function adicionar(req, res) {
    try {
        const {
            produto_id, loja_id, tamanho, cor, codigo_item,
            condicao, data_aquisicao, custo_aquisicao
        } = req.body;

        const resultado = await db.query(
            `INSERT INTO estoque (
        produto_id, loja_id, tamanho, cor, codigo_item,
        condicao, data_aquisicao, custo_aquisicao, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'disponivel')
      RETURNING *`,
            [produto_id, loja_id, tamanho, cor, codigo_item,
                condicao || 'excelente', data_aquisicao, custo_aquisicao]
        );

        res.status(201).json({
            mensagem: 'Item adicionado ao estoque com sucesso',
            item: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao adicionar ao estoque:', err);

        if (err.code === '23505') {
            return res.status(409).json({ erro: 'Código do item já existe' });
        }

        res.status(500).json({ erro: 'Erro ao adicionar item ao estoque' });
    }
}

/**
 * Atualizar item do estoque
 */
async function atualizar(req, res) {
    try {
        const { id } = req.params;
        const dados = req.body;

        const campos = Object.keys(dados);
        const valores = Object.values(dados);

        if (campos.length === 0) {
            return res.status(400).json({ erro: 'Nenhum campo para atualizar' });
        }

        const setClause = campos.map((campo, i) => `${campo} = $${i + 1}`).join(', ');

        const resultado = await db.query(
            `UPDATE estoque SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${campos.length + 1}
       RETURNING *`,
            [...valores, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Item não encontrado' });
        }

        res.json({
            mensagem: 'Item atualizado com sucesso',
            item: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao atualizar item:', err);
        res.status(500).json({ erro: 'Erro ao atualizar item' });
    }
}

/**
 * Atualizar status do item
 */
async function atualizarStatus(req, res) {
    try {
        const { id } = req.params;
        const { status, observacoes } = req.body;

        const statusValidos = ['disponivel', 'alugado', 'manutencao', 'limpeza', 'reservado', 'baixado'];

        if (!statusValidos.includes(status)) {
            return res.status(400).json({ erro: 'Status inválido' });
        }

        const resultado = await db.query(
            `UPDATE estoque 
       SET status = $1, observacoes = COALESCE($2, observacoes), updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
            [status, observacoes, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Item não encontrado' });
        }

        res.json({
            mensagem: 'Status atualizado com sucesso',
            item: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao atualizar status:', err);
        res.status(500).json({ erro: 'Erro ao atualizar status' });
    }
}

/**
 * Remover item
 */
async function remover(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            `UPDATE estoque SET status = 'baixado' WHERE id = $1 RETURNING id`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Item não encontrado' });
        }

        res.json({ mensagem: 'Item removido do estoque' });

    } catch (err) {
        console.error('Erro ao remover item:', err);
        res.status(500).json({ erro: 'Erro ao remover item' });
    }
}

/**
 * Relatório de estoque
 */
async function relatorio(req, res) {
    try {
        const { loja_id } = req.query;

        let whereClause = '';
        const params = [];

        if (loja_id) {
            whereClause = 'WHERE e.loja_id = $1';
            params.push(loja_id);
        }

        const resultado = await db.query(
            `SELECT 
        l.id as loja_id,
        l.nome as loja_nome,
        COUNT(*) as total_itens,
        COUNT(*) FILTER (WHERE e.status = 'disponivel') as disponiveis,
        COUNT(*) FILTER (WHERE e.status = 'alugado') as alugados,
        COUNT(*) FILTER (WHERE e.status = 'manutencao') as em_manutencao,
        COUNT(*) FILTER (WHERE e.status = 'limpeza') as em_limpeza,
        ROUND(COUNT(*) FILTER (WHERE e.status = 'disponivel')::numeric / COUNT(*)::numeric * 100, 2) as taxa_disponibilidade
      FROM estoque e
      JOIN lojas l ON e.loja_id = l.id
      ${whereClause}
      GROUP BY l.id, l.nome
      ORDER BY l.nome`,
            params
        );

        res.json(resultado.rows);

    } catch (err) {
        console.error('Erro no relatório:', err);
        res.status(500).json({ erro: 'Erro ao gerar relatório' });
    }
}

module.exports = {
    listar,
    adicionar,
    atualizar,
    atualizarStatus,
    remover,
    relatorio
};
