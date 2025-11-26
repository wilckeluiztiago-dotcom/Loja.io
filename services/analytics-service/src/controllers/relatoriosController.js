const db = require('../config/database');

async function relatorioVendas(req, res) {
    try {
        const { data_inicio, data_fim, loja_id } = req.query;

        let query = `
      SELECT 
        p.numero_pedido,
        p.created_at,
        c.nome as cliente_nome,
        l.nome as loja_nome,
        p.valor_total,
        p.status,
        p.metodo_pagamento
      FROM pedidos p
      LEFT JOIN clientes c ON p.cliente_id = c.id
      LEFT JOIN lojas l ON p.loja_id = l.id
      WHERE p.status NOT IN ('cancelado')
    `;

        const params = [];
        let paramIndex = 1;

        if (data_inicio) {
            query += ` AND p.created_at >= $${paramIndex}`;
            params.push(data_inicio);
            paramIndex++;
        }

        if (data_fim) {
            query += ` AND p.created_at <= $${paramIndex}`;
            params.push(data_fim);
            paramIndex++;
        }

        if (loja_id) {
            query += ` AND p.loja_id = $${paramIndex}`;
            params.push(loja_id);
        }

        query += ' ORDER BY p.created_at DESC';

        const resultado = await db.query(query, params);

        // Totais
        const totais = await db.query(
            `SELECT 
        COUNT(*) as total_pedidos,
        COALESCE(SUM(valor_total), 0) as receita_total
      FROM (${query}) subquery`,
            params
        );

        res.json({
            periodo: { inicio: data_inicio, fim: data_fim },
            vendas: resultado.rows,
            totais: totais.rows[0]
        });

    } catch (err) {
        console.error('Erro ao gerar relatório de vendas:', err);
        res.status(500).json({ erro: 'Erro ao gerar relatório' });
    }
}

async function relatorioEstoque(req, res) {
    try {
        const { loja_id, produto_id } = req.query;

        let query = `
      SELECT 
        p.nome as produto,
        l.nome as loja,
        e.tamanho,
        e.cor,
        COUNT(*) as quantidade_total,
        COUNT(*) FILTER (WHERE e.status = 'disponivel') as disponiveis,
        COUNT(*) FILTER (WHERE e.status = 'alugado') as alugados,
        COUNT(*) FILTER (WHERE e.status = 'manutencao') as em_manutencao
      FROM estoque e
      JOIN produtos p ON e.produto_id = p.id
      JOIN lojas l ON e.loja_id = l.id
      WHERE 1=1
    `;

        const params = [];
        let paramIndex = 1;

        if (loja_id) {
            query += ` AND e.loja_id = $${paramIndex}`;
            params.push(loja_id);
            paramIndex++;
        }

        if (produto_id) {
            query += ` AND e.produto_id = $${paramIndex}`;
            params.push(produto_id);
        }

        query += ' GROUP BY p.nome, l.nome, e.tamanho, e.cor ORDER BY p.nome, l.nome';

        const resultado = await db.query(query, params);

        res.json({
            estoque: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao gerar relatório de estoque:', err);
        res.status(500).json({ erro: 'Erro ao gerar relatório' });
    }
}

async function relatorioClientes(req, res) {
    try {
        const resultado = await db.query(
            `SELECT 
        c.nome,
        c.email,
        c.telefone,
        c.created_at as cadastro,
        COUNT(p.id) as total_pedidos,
        COALESCE(SUM(p.valor_total), 0) as valor_total_gasto,
        MAX(p.created_at) as ultimo_pedido
      FROM clientes c
      LEFT JOIN pedidos p ON c.id = p.cliente_id AND p.status NOT IN ('cancelado')
      GROUP BY c.id, c.nome, c.email, c.telefone, c.created_at
      ORDER BY valor_total_gasto DESC`
        );

        res.json({
            clientes: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao gerar relatório de clientes:', err);
        res.status(500).json({ erro: 'Erro ao gerar relatório' });
    }
}

async function relatorioFinanceiro(req, res) {
    try {
        const { data_inicio, data_fim } = req.query;

        let whereClause = "WHERE status NOT IN ('cancelado')";
        const params = [];
        let paramIndex = 1;

        if (data_inicio) {
            whereClause += ` AND created_at >= $${paramIndex}`;
            params.push(data_inicio);
            paramIndex++;
        }

        if (data_fim) {
            whereClause += ` AND created_at <= $${paramIndex}`;
            params.push(data_fim);
        }

        // Por método de pagamento
        const porMetodo = await db.query(
            `SELECT 
        metodo_pagamento,
        COUNT(*) as total_transacoes,
        COALESCE(SUM(valor_total), 0) as receita
      FROM pedidos ${whereClause}
      GROUP BY metodo_pagamento
      ORDER BY receita DESC`,
            params
        );

        // Por status
        const porStatus = await db.query(
            `SELECT 
        status,
        COUNT(*) as total_pedidos,
        COALESCE(SUM(valor_total), 0) as valor_total
      FROM pedidos ${whereClause}
      GROUP BY status
      ORDER BY total_pedidos DESC`,
            params
        );

        // Total geral
        const totais = await db.query(
            `SELECT 
        COUNT(*) as total_pedidos,
        COALESCE(SUM(valor_total), 0) as receita_total
      FROM pedidos ${whereClause}`,
            params
        );

        res.json({
            periodo: { inicio: data_inicio, fim: data_fim },
            totais: totais.rows[0],
            por_metodo_pagamento: porMetodo.rows,
            por_status: porStatus.rows
        });

    } catch (err) {
        console.error('Erro ao gerar relatório financeiro:', err);
        res.status(500).json({ erro: 'Erro ao gerar relatório' });
    }
}

module.exports = {
    relatorioVendas,
    relatorioEstoque,
    relatorioClientes,
    relatorioFinanceiro
};
