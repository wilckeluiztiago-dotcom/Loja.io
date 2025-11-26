const db = require('../config/database');

/**
 * Listar catálogo público de produtos
 */
async function listarCatalogo(req, res) {
    try {
        const {
            categoria,
            genero,
            ocasiao,
            preco_min,
            preco_max,
            limite = 20,
            pagina = 1
        } = req.query;

        let query = `
      SELECT 
        p.id, p.nome, p.slug, p.descricao, p.categoria_id,
        p.marca, p.genero, p.ocasioes, p.preco_diaria,
        p.preco_final_semana, p.cores, p.tamanhos, p.estilo,
        p.imagens, p.avaliacao_media, p.total_avaliacoes,
        c.nome as categoria_nome
      FROM produtos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
      WHERE p.ativo = true
    `;

        const params = [];
        let paramIndex = 1;

        if (categoria) {
            query += ` AND p.categoria_id = $${paramIndex}`;
            params.push(categoria);
            paramIndex++;
        }

        if (genero) {
            query += ` AND p.genero = $${paramIndex}`;
            params.push(genero);
            paramIndex++;
        }

        if (ocasiao) {
            query += ` AND $${paramIndex} = ANY(p.ocasioes)`;
            params.push(ocasiao);
            paramIndex++;
        }

        if (preco_min) {
            query += ` AND p.preco_diaria >= $${paramIndex}`;
            params.push(preco_min);
            paramIndex++;
        }

        if (preco_max) {
            query += ` AND p.preco_diaria <= $${paramIndex}`;
            params.push(preco_max);
            paramIndex++;
        }

        // Ordenação
        query += ` ORDER BY p.destaque DESC, p.avaliacao_media DESC, p.created_at DESC`;

        // Paginação
        const offset = (pagina - 1) * limite;
        query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        params.push(limite, offset);

        const resultado = await db.query(query, params);

        // Contar total para paginação
        let countQuery = 'SELECT COUNT(*) FROM produtos p WHERE p.ativo = true';
        const countParams = params.slice(0, paramIndex - 1); // Remover limit e offset

        if (params.length > 2) {
            countQuery += query.substring(query.indexOf('WHERE') + 13, query.indexOf('ORDER BY'));
        }

        const totalResultado = await db.query(countQuery, countParams);
        const total = parseInt(totalResultado.rows[0].count);

        res.json({
            produtos: resultado.rows,
            paginacao: {
                pagina: parseInt(pagina),
                limite: parseInt(limite),
                total,
                paginas: Math.ceil(total / limite)
            }
        });

    } catch (err) {
        console.error('Erro ao listar catálogo:', err);
        res.status(500).json({ erro: 'Erro ao buscar produtos' });
    }
}

/**
 * Obter detalhes de um produto
 */
async function obterProduto(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            `SELECT 
        p.*,
        c.nome as categoria_nome,
        c.slug as categoria_slug,
        (
          SELECT json_agg(json_build_object(
            'tamanho', e.tamanho,
            'cor', e.cor,
            'quantidade', COUNT(*),
            'disponivel', COUNT(*) FILTER (WHERE e.status = 'disponivel')
          ))
          FROM estoque e
          WHERE e.produto_id = p.id
          GROUP BY e.tamanho, e.cor
        ) as estoque_disponivel
      FROM produtos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
      WHERE p.id = $1`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Produto não encontrado' });
        }

        res.json(resultado.rows[0]);

    } catch (err) {
        console.error('Erro ao obter produto:', err);
        res.status(500).json({ erro: 'Erro ao buscar produto' });
    }
}

/**
 * Buscar produtos (com busca textual)
 */
async function buscar(req, res) {
    try {
        const { termo, limite = 20 } = req.body;

        if (!termo || termo.length < 3) {
            return res.status(400).json({ erro: 'Termo de busca deve ter no mínimo 3 caracteres' });
        }

        const resultado = await db.query(
            `SELECT 
        p.id, p.nome, p.slug, p.descricao, p.preco_diaria,
        p.imagens, p.genero, p.categoria_id,
        c.nome as categoria_nome,
        ts_rank(to_tsvector('portuguese', p.nome || ' ' || COALESCE(p.descricao, '')), 
                plainto_tsquery('portuguese', $1)) as relevancia
      FROM produtos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
      WHERE p.ativo = true
        AND to_tsvector('portuguese', p.nome || ' ' || COALESCE(p.descricao, '')) 
            @@ plainto_tsquery('portuguese', $1)
      ORDER BY relevancia DESC, p.destaque DESC
      LIMIT $2`,
            [termo, limite]
        );

        res.json({
            resultados: resultado.rows,
            total: resultado.rows.length
        });

    } catch (err) {
        console.error('Erro na busca:', err);
        res.status(500).json({ erro: 'Erro ao buscar produtos' });
    }
}

/**
 * Listar todos os produtos (admin)
 */
async function listar(req, res) {
    try {
        const resultado = await db.query(
            `SELECT 
        p.*,
        c.nome as categoria_nome,
        (SELECT COUNT(*) FROM estoque e WHERE e.produto_id = p.id) as total_estoque,
        (SELECT COUNT(*) FROM estoque e WHERE e.produto_id = p.id AND e.status = 'disponivel') as estoque_disponivel
      FROM produtos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
      ORDER BY p.created_at DESC`
        );

        res.json(resultado.rows);

    } catch (err) {
        console.error('Erro ao listar produtos:', err);
        res.status(500).json({ erro: 'Erro ao buscar produtos' });
    }
}

/**
 * Criar novo produto
 */
async function criar(req, res) {
    try {
        const {
            nome, slug, descricao, categoria_id, marca, genero,
            ocasioes, preco_diaria, preco_final_semana, deposito_caucao,
            cores, tamanhos, materiais, estilo, imagens
        } = req.body;

        const resultado = await db.query(
            `INSERT INTO produtos (
        nome, slug, descricao, categoria_id, marca, genero,
        ocasioes, preco_diaria, preco_final_semana, deposito_caucao,
        cores, tamanhos, materiais, estilo, imagens
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
            [nome, slug, descricao, categoria_id, marca, genero,
                ocasioes, preco_diaria, preco_final_semana, deposito_caucao,
                cores, tamanhos, materiais, estilo, imagens]
        );

        res.status(201).json({
            mensagem: 'Produto criado com sucesso',
            produto: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar produto:', err);

        if (err.code === '23505') { // Duplicate key
            return res.status(409).json({ erro: 'Já existe um produto com este slug' });
        }

        res.status(500).json({ erro: 'Erro ao criar produto' });
    }
}

/**
 * Atualizar produto
 */
async function atualizar(req, res) {
    try {
        const { id } = req.params;
        const dados = req.body;

        // Construir query dinâmica baseada nos campos fornecidos
        const campos = Object.keys(dados);
        const valores = Object.values(dados);

        if (campos.length === 0) {
            return res.status(400).json({ erro: 'Nenhum campo para atualizar' });
        }

        const setClause = campos.map((campo, i) => `${campo} = $${i + 1}`).join(', ');

        const resultado = await db.query(
            `UPDATE produtos SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${campos.length + 1}
       RETURNING *`,
            [...valores, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Produto não encontrado' });
        }

        res.json({
            mensagem: 'Produto atualizado com sucesso',
            produto: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao atualizar produto:', err);
        res.status(500).json({ erro: 'Erro ao atualizar produto' });
    }
}

/**
 * Deletar produto (soft delete)
 */
async function deletar(req, res) {
    try {
        const { id } = req.params;

        const resultado = await db.query(
            'UPDATE produtos SET ativo = false WHERE id = $1 RETURNING id',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Produto não encontrado' });
        }

        res.json({ mensagem: 'Produto deletado com sucesso' });

    } catch (err) {
        console.error('Erro ao deletar produto:', err);
        res.status(500).json({ erro: 'Erro ao deletar produto' });
    }
}

/**
 * Verificar disponibilidade de produto em período
 */
async function verificarDisponibilidade(req, res) {
    try {
        const { id } = req.params;
        const { data_inicio, data_fim, loja_id, tamanho, cor } = req.body;

        let query = `
      SELECT 
        e.id, e.tamanho, e.cor, e.codigo_item, e.condicao,
        COUNT(pi.id) as alugueis_periodo
      FROM estoque e
      LEFT JOIN pedidos_itens pi ON pi.estoque_id = e.id
      LEFT JOIN pedidos p ON p.id = pi.pedido_id
        AND p.status NOT IN ('cancelado', 'finalizado')
        AND (
          (p.data_retirada <= $2 AND p.data_devolucao_prevista >= $1)
          OR
          (p.data_retirada >= $1 AND p.data_retirada <= $2)
        )
      WHERE e.produto_id = $3
        AND e.status = 'disponivel'
    `;

        const params = [data_inicio, data_fim, id];
        let paramIndex = 4;

        if (loja_id) {
            query += ` AND e.loja_id = $${paramIndex}`;
            params.push(loja_id);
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

        query += ` GROUP BY e.id HAVING COUNT(pi.id) = 0`;

        const resultado = await db.query(query, params);

        res.json({
            disponivel: resultado.rows.length > 0,
            quantidade: resultado.rows.length,
            itens: resultado.rows
        });

    } catch (err) {
        console.error('Erro ao verificar disponibilidade:', err);
        res.status(500).json({ erro: 'Erro ao verificar disponibilidade' });
    }
}

module.exports = {
    listarCatalogo,
    obterProduto,
    buscar,
    listar,
    criar,
    atualizar,
    deletar,
    verificarDisponibilidade
};
