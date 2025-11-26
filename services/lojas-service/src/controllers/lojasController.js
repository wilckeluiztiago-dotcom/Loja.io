const db = require('../config/database');

async function listarLojas(req, res) {
    try {
        const { ativo } = req.query;

        let query = 'SELECT * FROM lojas';
        const params = [];

        if (ativo !== undefined) {
            query += ' WHERE ativo = $1';
            params.push(ativo === 'true');
        }

        query += ' ORDER BY nome ASC';

        const resultado = await db.query(query, params);

        res.json({ lojas: resultado.rows });

    } catch (err) {
        console.error('Erro ao listar lojas:', err);
        res.status(500).json({ erro: 'Erro ao buscar lojas' });
    }
}

async function obterLoja(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            'SELECT * FROM lojas WHERE id = $1',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Loja não encontrada' });
        }

        res.json(resultado.rows[0]);

    } catch (err) {
        console.error('Erro ao obter loja:', err);
        res.status(500).json({ erro: 'Erro ao buscar loja' });
    }
}

async function criarLoja(req, res) {
    try {
        const {
            nome, slug, cnpj, telefone, email,
            endereco, cidade, estado, cep,
            horario_funcionamento, responsavel
        } = req.body;

        const resultado = await db.query(
            `INSERT INTO lojas (
        nome, slug, cnpj, telefone, email,
        endereco, cidade, estado, cep,
        horario_funcionamento, responsavel
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
            [nome, slug, cnpj, telefone, email, endereco,
                cidade, estado, cep, horario_funcionamento, responsavel]
        );

        res.status(201).json({
            mensagem: 'Loja criada com sucesso',
            loja: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar loja:', err);

        if (err.code === '23505') {
            return res.status(409).json({ erro: 'CNPJ ou slug já cadastrado' });
        }

        res.status(500).json({ erro: 'Erro ao criar loja' });
    }
}

async function atualizarLoja(req, res) {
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
            `UPDATE lojas SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${campos.length + 1}
       RETURNING *`,
            [...valores, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Loja não encontrada' });
        }

        res.json({
            mensagem: 'Loja atualizada com sucesso',
            loja: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao atualizar loja:', err);
        res.status(500).json({ erro: 'Erro ao atualizar loja' });
    }
}

async function obterEstoqueLoja(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            `SELECT 
        p.id as produto_id,
        p.nome as produto_nome,
        p.slug,
        e.tamanho,
        e.cor,
        COUNT(*) as quantidade_total,
        COUNT(*) FILTER (WHERE e.status = 'disponivel') as quantidade_disponivel,
        COUNT(*) FILTER (WHERE e.status = 'alugado') as quantidade_alugada,
        COUNT(*) FILTER (WHERE e.status = 'manutencao') as quantidade_manutencao
      FROM estoque e
      JOIN produtos p ON e.produto_id = p.id
      WHERE e.loja_id = $1
      GROUP BY p.id, p.nome, p.slug, e.tamanho, e.cor
      ORDER BY p.nome, e.tamanho, e.cor`,
            [id]
        );

        res.json({ estoque: resultado.rows });

    } catch (err) {
        console.error('Erro ao obter estoque:', err);
        res.status(500).json({ erro: 'Erro ao buscar estoque' });
    }
}

async function obterMetricas(req, res) {
    try {
        const { id } = req.params;
        const { data_inicio, data_fim } = req.query;

        let pedidosQuery = `
      SELECT 
        COUNT(*) as total_pedidos,
        COALESCE(SUM(valor_total), 0) as receita_total,
        COALESCE(AVG(valor_total), 0) as ticket_medio
      FROM pedidos
      WHERE loja_id = $1
        AND status NOT IN ('cancelado')
    `;

        const params = [id];
        let paramIndex = 2;

        if (data_inicio) {
            pedidosQuery += ` AND created_at >= $${paramIndex}`;
            params.push(data_inicio);
            paramIndex++;
        }

        if (data_fim) {
            pedidosQuery += ` AND created_at <= $${paramIndex}`;
            params.push(data_fim);
        }

        const pedidos = await db.query(pedidosQuery, params);

        const estoque = await db.query(
            `SELECT 
        COUNT(*) as total_itens,
        COUNT(*) FILTER (WHERE status = 'disponivel') as disponiveis,
        COUNT(*) FILTER (WHERE status = 'alugado') as alugados
      FROM estoque
      WHERE loja_id = $1`,
            [id]
        );

        res.json({
            loja_id: id,
            periodo: { inicio: data_inicio, fim: data_fim },
            pedidos: pedidos.rows[0],
            estoque: estoque.rows[0]
        });

    } catch (err) {
        console.error('Erro ao obter métricas:', err);
        res.status(500).json({ erro: 'Erro ao buscar métricas' });
    }
}

module.exports = {
    listarLojas,
    obterLoja,
    criarLoja,
    atualizarLoja,
    obterEstoqueLoja,
    obterMetricas
};
