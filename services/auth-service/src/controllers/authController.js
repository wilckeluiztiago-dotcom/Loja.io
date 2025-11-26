const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { validarRegistro, validarLogin } = require('../validators/authValidators');

const JWT_SECRET = process.env.JWT_SECRET || 'seu_jwt_secret_super_seguro_2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Registro de novo usuário
 */
async function registro(req, res) {
    try {
        const { error, value } = validarRegistro(req.body);
        if (error) {
            return res.status(400).json({ erro: error.details[0].message });
        }

        const { nome, email, senha, telefone, tipo_usuario } = value;

        // Verificar se o email já existe
        const usuarioExistente = await db.query(
            'SELECT id FROM usuarios WHERE email = $1',
            [email]
        );

        if (usuarioExistente.rows.length > 0) {
            return res.status(409).json({ erro: 'Email já cadastrado' });
        }

        // Hash da senha
        const senhaHash = await bcrypt.hash(senha, 10);

        // Inserir usuário
        const resultado = await db.query(
            `INSERT INTO usuarios (nome, email, senha_hash, telefone, tipo_usuario)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nome, email, tipo_usuario, created_at`,
            [nome, email, senhaHash, telefone, tipo_usuario || 'cliente']
        );

        const usuario = resultado.rows[0];

        // Se for cliente, criar registro na tabela clientes
        if (!tipo_usuario || tipo_usuario === 'cliente') {
            await db.query(
                'INSERT INTO clientes (usuario_id) VALUES ($1)',
                [usuario.id]
            );
        }

        // Gerar token
        const token = jwt.sign(
            {
                id: usuario.id,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.status(201).json({
            mensagem: 'Usuário criado com sucesso',
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario
            },
            token
        });

    } catch (err) {
        console.error('Erro no registro:', err);
        res.status(500).json({ erro: 'Erro ao criar usuário' });
    }
}

/**
 * Login
 */
async function login(req, res) {
    try {
        const { error, value } = validarLogin(req.body);
        if (error) {
            return res.status(400).json({ erro: error.details[0].message });
        }

        const { email, senha } = value;

        // Buscar usuário
        const resultado = await db.query(
            `SELECT id, nome, email, senha_hash, tipo_usuario, ativo 
       FROM usuarios 
       WHERE email = $1`,
            [email]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).json({ erro: 'Credenciais inválidas' });
        }

        const usuario = resultado.rows[0];

        // Verificar se está ativo
        if (!usuario.ativo) {
            return res.status(403).json({ erro: 'Usuário inativo' });
        }

        // Verificar senha
        const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
        if (!senhaValida) {
            return res.status(401).json({ erro: 'Credenciais inválidas' });
        }

        // Gerar token
        const token = jwt.sign(
            {
                id: usuario.id,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.json({
            mensagem: 'Login realizado com sucesso',
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario
            },
            token
        });

    } catch (err) {
        console.error('Erro no login:', err);
        res.status(500).json({ erro: 'Erro ao fazer login' });
    }
}

/**
 * Validar token
 */
async function validarToken(req, res) {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ valido: false, erro: 'Token não fornecido' });
        }

        jwt.verify(token, JWT_SECRET, async (err, decoded) => {
            if (err) {
                return res.status(403).json({ valido: false, erro: 'Token inválido' });
            }

            // Verificar se usuário ainda existe e está ativo
            const resultado = await db.query(
                'SELECT id, nome, email, tipo_usuario FROM usuarios WHERE id = $1 AND ativo = true',
                [decoded.id]
            );

            if (resultado.rows.length === 0) {
                return res.status(404).json({ valido: false, erro: 'Usuário não encontrado' });
            }

            res.json({
                valido: true,
                usuario: resultado.rows[0]
            });
        });

    } catch (err) {
        console.error('Erro na validação:', err);
        res.status(500).json({ valido: false, erro: 'Erro na validação' });
    }
}

/**
 * Refresh token
 */
async function refreshToken(req, res) {
    try {
        const { token: oldToken } = req.body;

        if (!oldToken) {
            return res.status(400).json({ erro: 'Token não fornecido' });
        }

        // Decodificar sem verificar (para pegar o ID mesmo se expirado)
        const decoded = jwt.decode(oldToken);

        if (!decoded) {
            return res.status(400).json({ erro: 'Token inválido' });
        }

        // Verificar se usuário existe
        const resultado = await db.query(
            'SELECT id, email, tipo_usuario FROM usuarios WHERE id = $1 AND ativo = true',
            [decoded.id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: 'Usuário não encontrado' });
        }

        const usuario = resultado.rows[0];

        // Gerar novo token
        const newToken = jwt.sign(
            {
                id: usuario.id,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.json({ token: newToken });

    } catch (err) {
        console.error('Erro no refresh:', err);
        res.status(500).json({ erro: 'Erro ao renovar token' });
    }
}

/**
 * Logout (pode ser usado para blacklist de tokens no Redis - implementação futura)
 */
async function logout(req, res) {
    res.json({ mensagem: 'Logout realizado com sucesso' });
}

/**
 * Esqueci minha senha (placeholder - implementar envio de email)
 */
async function esqueciSenha(req, res) {
    const { email } = req.body;

    // TODO: Implementar envio de email com link de reset

    res.json({
        mensagem: 'Se o email existir, você receberá instruções para resetar a senha'
    });
}

/**
 * Resetar senha
 */
async function resetarSenha(req, res) {
    // TODO: Implementar reset de senha com token

    res.json({ mensagem: 'Senha resetada com sucesso' });
}

module.exports = {
    registro,
    login,
    validarToken,
    refreshToken,
    logout,
    esqueciSenha,
    resetarSenha
};
