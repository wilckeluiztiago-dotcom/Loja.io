const db = require('../config/database');

/**
 * Gerar número único de pedido
 */
function gerarNumeroPedido() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `PED-${timestamp}-${random}`;
}

/**
 * Listar pedidos
 */
async function listar(req, res) {
    try {
        const { cliente_id, loja_id, status, data_inicio, data_fim } = req.query;

        let query = `
      SELECT 
        p.*,
        c.nome as cliente_nome,
        l.nome as loja_nome,
        u.nome as atendente_nome,
        (
          SELECT json_agg(json_build_object(
            'produto_id', prod.id,
            'produto_nome', prod.nome,
            'quantidade', pi.quantidade,
            'preco_unitario', pi.preco_unitario
          ))
          FROM pedidos_itens pi
          JOIN produtos prod ON pi.produto_id = prod.id
          WHERE pi.pedido_id = p.id
        ) as itens
      FROM pedidos p
      LEFT JOIN clientes c ON p.cliente_id = c.id
      LEFT JOIN lojas l ON p.loja_id = l.id
      LEFT JOIN usuarios u ON p.atendido_por = u.id
      WHERE 1=1
    `;

        const params = [];
        let paramIndex = 1;

        if (cliente_id) {
            query += ` AND p.cliente_id = $${paramIndex}`;
            params.push(cliente_id);
            paramIndex++;
        }

        if (loja_id) {
            query += ` AND p.loja_id = $${paramIndex}`;
            params.push(loja_id);
            paramIndex++;
        }

        if (status) {
            query += ` AND p.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (data_inicio) {
            query += ` AND p.data_retirada >= $${paramIndex}`;
            params.push(data_inicio);
            paramIndex++;
        }

        if (data_fim) {
            query += ` AND p.data_devolucao_prevista <= $${paramIndex}`;
            params.push(data_fim);
            paramIndex++;
        }

        query += ` ORDER BY p.created_at DESC`;

        const resultado = await db.query(query, params);
        res.json(resultado.rows);

    } catch (err) {
        console.error('Erro ao listar pedidos:', err);
        res.status(500).json({ erro: 'Erro ao buscar pedidos' });
    }
}

/**
 * Obter pedido por ID
 */
async function obter(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            `SELECT 
        p.*,
        c.nome as cliente_nome,
        c.cpf as cliente_cpf,
        u_cliente.email as cliente_email,
        l.nome as loja_nome,
        l.endereco as loja_endereco,
        u_atendente.nome as atendente_nome,
        (
          SELECT json_agg(json_build_object(
            'id', pi.id,
            'produto_id', prod.id,
            'produto_nome', prod.nome,
            'estoque_id', pi.estoque_id,
            'quantidade', pi.quantidade,
            'preco_unitario', pi.preco_unitario,
            'subtotal', pi.subtotal,
            'condicao_retirada', pi.condicao_retirada,
            'condicao_devolucao', pi.condicao_devolucao
          ))
          FROM pedidos_itens pi
          JOIN produtos prod ON pi.produto_id = prod.id
          WHERE pi.pedido_id = p.id
        ) as itens
      FROM pedidos p
      LEFT JOIN clientes c ON p.cliente_id = c.id
      LEFT JOIN usuarios u_cliente ON c.usuario_id = u_cliente.id
      LEFT JOIN lojas l ON p.loja_id = l.id
      LEFT JOIN usuarios u_atendente ON p.atendido_por = u_atendente.id
      WHERE p.id = $1`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Pedido não encontrado' });
        }

        res.json(resultado.rows[0]);

    } catch (err) {
        console.error('Erro ao obter pedido:', err);
        res.status(500).json({ erro: 'Erro ao buscar pedido' });
    }
}

/**
 * Criar novo pedido
 */
async function criar(req, res) {
    const client = await db.pool.connect();

    try {
        await client.query('BEGIN');

        const {
            cliente_id, loja_id, data_retirada, data_devolucao_prevista,
            itens, tipo_entrega, endereco_entrega, metodo_pagamento
        } = req.body;

        // Validações básicas
        if (!itens || itens.length === 0) {
            throw new Error('O pedido deve conter pelo menos um item');
        }

        // Calcular valores
        let subtotal = 0;
        let deposito_total = 0;

        for (const item of itens) {
            subtotal += item.preco_unitario * item.quantidade;

            // Buscar depósito do produto
            const produtoResult = await client.query(
                'SELECT deposito_caucao FROM produtos WHERE id = $1',
                [item.produto_id]
            );
            if (produtoResult.rows[0]) {
                deposito_total += produtoResult.rows[0].deposito_caucao * item.quantidade;
            }
        }

        const taxa_entrega = tipo_entrega === 'entrega_domicilio' ? 25.00 : 0;
        const total = subtotal + taxa_entrega;

        // Criar pedido
        const numero_pedido = gerarNumeroPedido();

        const pedidoResult = await client.query(
            `INSERT INTO pedidos (
        numero_pedido, cliente_id, loja_id, data_retirada, data_devolucao_prevista,
        subtotal, taxa_entrega, deposito_caucao, total,
        metodo_pagamento, tipo_entrega, endereco_entrega, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pendente')
      RETURNING *`,
            [numero_pedido, cliente_id, loja_id, data_retirada, data_devolucao_prevista,
                subtotal, taxa_entrega, deposito_total, total,
                metodo_pagamento, tipo_entrega, endereco_entrega]
        );

        const pedido = pedidoResult.rows[0];

        // Inserir itens do pedido
        for (const item of itens) {
            // Reservar item do estoque
            const estoqueResult = await client.query(
                `SELECT id FROM estoque 
         WHERE produto_id = $1 AND status = 'disponivel' AND loja_id = $2
         LIMIT 1`,
                [item.produto_id, loja_id]
            );

            if (estoqueResult.rows.length === 0) {
                throw new Error(`Produto ${item.produto_id} não disponível no estoque`);
            }

            const estoque_id = estoqueResult.rows[0].id;

            // Atualizar status do estoque para reservado
            await client.query(
                `UPDATE estoque SET status = 'reservado' WHERE id = $1`,
                [estoque_id]
            );

            // Inserir item do pedido
            await client.query(
                `INSERT INTO pedidos_itens (
          pedido_id, estoque_id, produto_id, quantidade, preco_unitario, subtotal
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
                [pedido.id, estoque_id, item.produto_id, item.quantidade,
                item.preco_unitario, item.preco_unitario * item.quantidade]
            );
        }

        // Adicionar ao histórico
        await client.query(
            `UPDATE pedidos 
       SET historico = COALESCE(historico, '{}') || $1::jsonb
       WHERE id = $2`,
            [
                JSON.stringify([{
                    status: 'pendente',
                    data: new Date().toISOString(),
                    descricao: 'Pedido criado'
                }]),
                pedido.id
            ]
        );

        await client.query('COMMIT');

        res.status(201).json({
            mensagem: 'Pedido criado com sucesso',
            pedido
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Erro ao criar pedido:', err);
        res.status(500).json({ erro: err.message || 'Erro ao criar pedido' });
    } finally {
        client.release();
    }
}

/**
 * Atualizar pedido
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
            `UPDATE pedidos SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${campos.length + 1}
       RETURNING *`,
            [...valores, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Pedido não encontrado' });
        }

        res.json({
            mensagem: 'Pedido atualizado com sucesso',
            pedido: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao atualizar pedido:', err);
        res.status(500).json({ erro: 'Erro ao atualizar pedido' });
    }
}

/**
 * Atualizar status do pedido (workflow)
 */
async function atualizarStatus(req, res) {
    const client = await db.pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { status, observacao } = req.body;

        const statusValidos = [
            'pendente', 'confirmado', 'em_preparacao', 'pronto_retirada',
            'alugado', 'devolvido', 'em_analise', 'finalizado', 'cancelado'
        ];

        if (!statusValidos.includes(status)) {
            throw new Error('Status inválido');
        }

        // Atualizar status
        const resultado = await client.query(
            `UPDATE pedidos SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
            [status, id]
        );

        if (resultado.rows.length === 0) {
            throw new Error('Pedido não encontrado');
        }

        // Se status for "alugado", atualizar estoque
        if (status === 'alugado') {
            await client.query(
                `UPDATE estoque e SET status = 'alugado'
         FROM pedidos_itens pi
         WHERE pi.pedido_id = $1 AND e.id = pi.estoque_id`,
                [id]
            );
        }

        // Adicionar ao histórico
        const historicoEntry = {
            status,
            data: new Date().toISOString(),
            descricao: observacao || `Status alterado para ${status}`
        };

        await client.query(
            `UPDATE pedidos 
       SET historico = COALESCE(historico, '[]'::jsonb) || $1::jsonb
       WHERE id = $2`,
            [JSON.stringify([historicoEntry]), id]
        );

        await client.query('COMMIT');

        res.json({
            mensagem: 'Status atualizado com sucesso',
            pedido: resultado.rows[0]
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Erro ao atualizar status:', err);
        res.status(500).json({ erro: err.message });
    } finally {
        client.release();
    }
}

/**
 * Cancelar pedido
 */
async function cancelar(req, res) {
    const client = await db.pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { motivo } = req.body;

        // Liberar itens do estoque
        await client.query(
            `UPDATE estoque e SET status = 'disponivel'
       FROM pedidos_itens pi
       WHERE pi.pedido_id = $1 AND e.id = pi.estoque_id`,
            [id]
        );

        // Atualizar status do pedido
        await client.query(
            `UPDATE pedidos SET status = 'cancelado', observacoes = $1
       WHERE id = $2`,
            [motivo, id]
        );

        await client.query('COMMIT');

        res.json({ mensagem: 'Pedido cancelado com sucesso' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Erro ao cancelar pedido:', err);
        res.status(500).json({ erro: 'Erro ao cancelar pedido' });
    } finally {
        client.release();
    }
}

/**
 * Processar devolução
 */
async function devolver(req, res) {
    const client = await db.pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { itens_avaliacao } = req.body;

        // Atualizar data de devolução
        await client.query(
            `UPDATE pedidos SET data_devolucao_real = CURRENT_DATE, status = 'devolvido'
       WHERE id = $1`,
            [id]
        );

        // Processar avaliação de cada item
        for (const item of itens_avaliacao) {
            await client.query(
                `UPDATE pedidos_itens 
         SET condicao_devolucao = $1, observacoes_devolucao = $2, multa_dano = $3
         WHERE id = $4`,
                [item.condicao, item.observacoes, item.multa || 0, item.item_id]
            );

            // Atualizar status do estoque
            const novoStatus = item.condicao === 'precisa_reparo' ? 'manutencao' : 'limpeza';

            await client.query(
                `UPDATE estoque 
         SET status = $1, condicao = $2, total_usos = total_usos + 1
         WHERE id = (SELECT estoque_id FROM pedidos_itens WHERE id = $3)`,
                [novoStatus, item.condicao, item.item_id]
            );
        }

        await client.query('COMMIT');

        res.json({ mensagem: 'Devolução processada com sucesso' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Erro ao processar devolução:', err);
        res.status(500).json({ erro: 'Erro ao processar devolução' });
    } finally {
        client.release();
    }
}

/**
 * Histórico do pedido
 */
async function historico(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            'SELECT historico FROM pedidos WHERE id = $1',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Pedido não encontrado' });
        }

        res.json({
            historico: resultado.rows[0].historico || []
        });

    } catch (err) {
        console.error('Erro ao buscar histórico:', err);
        res.status(500).json({ erro: 'Erro ao buscar histórico' });
    }
}

module.exports = {
    listar,
    obter,
    criar,
    atualizar,
    atualizarStatus,
    cancelar,
    devolver,
    historico
};
