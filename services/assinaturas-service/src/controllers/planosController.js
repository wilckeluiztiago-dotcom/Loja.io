const db = require('../config/database');

/**
 * Listar todos os planos ativos
 */
async function listarPlanos(req, res) {
    try {
        const resultado = await db.query(
            `SELECT * FROM planos_assinatura 
       WHERE ativo = true 
       ORDER BY preco_mensal ASC`
        );

        res.json({ planos: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar planos:', err);
        res.status(500).json({ erro: 'Erro ao buscar planos' });
    }
}

/**
 * Obter detalhes de um plano
 */
async function obterPlano(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            'SELECT * FROM planos_assinatura WHERE id = $1',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Plano não encontrado' });
        }

        res.json(resultado.rows[0]);

    } catch (err) {
        console.error('Erro ao obter plano:', err);
        res.status(500).json({ erro: 'Erro ao buscar plano' });
    }
}

/**
 * Criar novo plano (admin)
 */
async function criarPlano(req, res) {
    try {
        const {
            nome, descricao, preco_mensal, limite_pecas,
            categoria_permitidas, troca_mensal, desconto_adicional,
            prioridade_novidades
        } = req.body;

        const resultado = await db.query(
            `INSERT INTO planos_assinatura (
        nome, descricao, preco_mensal, limite_pecas,
        categoria_permitidas, troca_mensal, desconto_adicional,
        prioridade_novidades
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
            [nome, descricao, preco_mensal, limite_pecas,
                categoria_permitidas, troca_mensal, desconto_adicional,
                prioridade_novidades]
        );

        res.status(201).json({
            mensagem: 'Plano criado com sucesso',
            plano: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar plano:', err);
        res.status(500).json({ erro: 'Erro ao criar plano' });
    }
}

/**
 * Atualizar plano (admin)
 */
async function atualizarPlano(req, res) {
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
            `UPDATE planos_assinatura SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${campos.length + 1}
       RETURNING *`,
            [...valores, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Plano não encontrado' });
        }

        res.json({
            mensagem: 'Plano atualizado com sucesso',
            plano: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao atualizar plano:', err);
        res.status(500).json({ erro: 'Erro ao atualizar plano' });
    }
}

/**
 * Desativar plano (soft delete)
 */
async function desativarPlano(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            'UPDATE planos_assinatura SET ativo = false WHERE id = $1 RETURNING id',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Plano não encontrado' });
        }

        res.json({ mensagem: 'Plano desativado com sucesso' });

    } catch (err) {
        console.error('Erro ao desativar plano:', err);
        res.status(500).json({ erro: 'Erro ao desativar plano' });
    }
}

module.exports = {
    listarPlanos,
    obterPlano,
    criarPlano,
    atualizarPlano,
    desativarPlano
};
