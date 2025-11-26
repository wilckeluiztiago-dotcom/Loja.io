const express = require('express');
const db = require('../config/database');

const router = express.Router();

// Listar categorias
router.get('/', async (req, res) => {
    try {
        const resultado = await db.query(
            `SELECT * FROM categorias WHERE ativa = true ORDER BY ordem, nome`
        );
        res.json(resultado.rows);
    } catch (err) {
        console.error('Erro ao listar categorias:', err);
        res.status(500).json({ erro: 'Erro ao buscar categorias' });
    }
});

// Criar categoria
router.post('/', async (req, res) => {
    try {
        const { nome, slug, descricao, categoria_pai_id, icone, ordem } = req.body;

        const resultado = await db.query(
            `INSERT INTO categorias (nome, slug, descricao, categoria_pai_id, icone, ordem)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [nome, slug, descricao, categoria_pai_id, icone, ordem || 0]
        );

        res.status(201).json({
            mensagem: 'Categoria criada com sucesso',
            categoria: resultado.rows[0]
        });

    } catch (err) {
        console.error('Erro ao criar categoria:', err);
        res.status(500).json({ erro: 'Erro ao criar categoria' });
    }
});

module.exports = router;
