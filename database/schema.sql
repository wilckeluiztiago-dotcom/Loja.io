-- Schema do Banco de Dados - Sistema ERP e E-commerce de Vestuário
-- PostgreSQL 16+

-- Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- Para busca full-text

-- ========================================
-- TABELAS DE AUTENTICAÇÃO E USUÁRIOS
-- ========================================

CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    telefone VARCHAR(20),
    tipo_usuario VARCHAR(50) NOT NULL, -- 'admin', 'gerente', 'vendedor', 'cliente'
    ativo BOOLEAN DEFAULT true,
    email_verificado BOOLEAN DEFAULT false,
    foto_perfil TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_usuarios_email ON usuarios(email);
CREATE INDEX idx_usuarios_tipo ON usuarios(tipo_usuario);

-- ========================================
-- TABELAS DE MULTI-LOJAS
-- ========================================

CREATE TABLE lojas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    cnpj VARCHAR(18) UNIQUE,
    endereco TEXT NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado VARCHAR(2) NOT NULL,
    cep VARCHAR(9) NOT NULL,
    telefone VARCHAR(20),
    email VARCHAR(255),
    horario_funcionamento JSONB, -- {"seg-sex": "9:00-18:00", "sab": "9:00-13:00"}
    coordenadas_gps POINT, -- Para mapas
    ativa BOOLEAN DEFAULT true,
    configuracoes JSONB, -- Configurações específicas da loja
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_lojas_slug ON lojas(slug);
CREATE INDEX idx_lojas_cidade ON lojas(cidade);

-- Relacionamento usuários-lojas (gerentes, vendedores)
CREATE TABLE usuarios_lojas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    loja_id UUID REFERENCES lojas(id) ON DELETE CASCADE,
    funcao VARCHAR(50) NOT NULL, -- 'gerente', 'vendedor', 'atendente'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(usuario_id, loja_id)
);

-- ========================================
-- TABELAS DE PRODUTOS/VESTUÁRIO
-- ========================================

CREATE TABLE categorias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    descricao TEXT,
    categoria_pai_id UUID REFERENCES categorias(id),
    icone VARCHAR(50),
    ordem INTEGER DEFAULT 0,
    ativa BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE produtos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    descricao TEXT,
    categoria_id UUID REFERENCES categorias(id),
    marca VARCHAR(100),
    genero VARCHAR(20), -- 'masculino', 'feminino', 'unissex', 'infantil'
    ocasioes TEXT[], -- ['casamento', 'formatura', 'festa', 'corporativo']
    
    -- Precificação
    preco_diaria DECIMAL(10, 2) NOT NULL,
    preco_final_semana DECIMAL(10, 2),
    preco_semanal DECIMAL(10, 2),
    deposito_caucao DECIMAL(10, 2),
    
    -- Informações do vestuário
    cores TEXT[], -- ['preto', 'azul marinho', 'vinho']
    tamanhos TEXT[], -- ['PP', 'P', 'M', 'G', 'GG', '38', '40', '42']
    materiais TEXT[], -- ['algodão', 'seda', 'poliéster']
    estilo VARCHAR(100), -- 'clássico', 'moderno', 'vintage'
    
    -- Gestão
    ativo BOOLEAN DEFAULT true,
    destaque BOOLEAN DEFAULT false,
    imagens TEXT[], -- URLs das imagens
    video_url TEXT,
    instrucoes_cuidado TEXT,
    
    -- Métricas
    total_alugueis INTEGER DEFAULT 0,
    avaliacao_media DECIMAL(3, 2) DEFAULT 0,
    total_avaliacoes INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_produtos_categoria ON produtos(categoria_id);
CREATE INDEX idx_produtos_slug ON produtos(slug);
CREATE INDEX idx_produtos_genero ON produtos(genero);
CREATE INDEX idx_produtos_destaque ON produtos(destaque) WHERE destaque = true;
CREATE INDEX idx_produtos_busca ON produtos USING gin(to_tsvector('portuguese', nome || ' ' || COALESCE(descricao, '')));

-- Estoque por loja e variação
CREATE TABLE estoque (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    produto_id UUID REFERENCES produtos(id) ON DELETE CASCADE,
    loja_id UUID REFERENCES lojas(id) ON DELETE CASCADE,
    tamanho VARCHAR(10) NOT NULL,
    cor VARCHAR(50) NOT NULL,
    codigo_item VARCHAR(50) UNIQUE NOT NULL, -- Código de barras ou RFID
    
    -- Status
    status VARCHAR(30) NOT NULL DEFAULT 'disponivel', 
    -- 'disponivel', 'alugado', 'manutencao', 'limpeza', 'reservado', 'baixado'
    
    condicao VARCHAR(30) DEFAULT 'excelente', -- 'excelente', 'bom', 'regular', 'precisa_reparo'
    
    -- Rastreamento
    data_aquisicao DATE,
    custo_aquisicao DECIMAL(10, 2),
    total_usos INTEGER DEFAULT 0,
    ultima_manutencao DATE,
    proxima_manutencao DATE,
    
    observacoes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(produto_id, loja_id, codigo_item)
);

CREATE INDEX idx_estoque_produto ON estoque(produto_id);
CREATE INDEX idx_estoque_loja ON estoque(loja_id);
CREATE INDEX idx_estoque_status ON estoque(status);
CREATE INDEX idx_estoque_codigo ON estoque(codigo_item);

-- ========================================
-- TABELAS DE CLIENTES
-- ========================================

CREATE TABLE clientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    cpf VARCHAR(14) UNIQUE,
    data_nascimento DATE,
    
    -- Endereço
    endereco TEXT,
    cidade VARCHAR(100),
    estado VARCHAR(2),
    cep VARCHAR(9),
    
    -- Preferências
    tamanho_preferido VARCHAR(10),
    cores_preferidas TEXT[],
    ocasioes_interesse TEXT[],
    
    -- Métricas
    total_alugueis INTEGER DEFAULT 0,
    total_gasto DECIMAL(10, 2) DEFAULT 0,
    score_fidelidade INTEGER DEFAULT 0,
    
    -- Assinatura
    assinante BOOLEAN DEFAULT false,
    plano_assinatura_id UUID,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_clientes_usuario ON clientes(usuario_id);
CREATE INDEX idx_clientes_cpf ON clientes(cpf);

-- ========================================
-- TABELAS DE PEDIDOS E ALUGUEL
-- ========================================

CREATE TABLE pedidos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_pedido VARCHAR(20) UNIQUE NOT NULL,
    cliente_id UUID REFERENCES clientes(id),
    loja_id UUID REFERENCES lojas(id),
    
    -- Datas do aluguel
    data_retirada DATE NOT NULL,
    data_devolucao_prevista DATE NOT NULL,
    data_devolucao_real DATE,
    
    -- Status do pedido
    status VARCHAR(30) NOT NULL DEFAULT 'pendente',
    -- 'pendente', 'confirmado', 'em_preparacao', 'pronto_retirada', 
    -- 'alugado', 'devolvido', 'em_analise', 'finalizado', 'cancelado'
    
    -- Valores
    subtotal DECIMAL(10, 2) NOT NULL,
    desconto DECIMAL(10, 2) DEFAULT 0,
    taxa_entrega DECIMAL(10, 2) DEFAULT 0,
    deposito_caucao DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    
    -- Pagamento
    metodo_pagamento VARCHAR(50),
    status_pagamento VARCHAR(30) DEFAULT 'pendente', -- 'pendente', 'pago', 'reembolsado'
    caucao_devolvido BOOLEAN DEFAULT false,
    
    -- Entrega
    tipo_entrega VARCHAR(30) DEFAULT 'retirada_loja', -- 'retirada_loja', 'entrega_domicilio'
    endereco_entrega TEXT,
    
    -- Workflow
    atendido_por UUID REFERENCES usuarios(id),
    observacoes TEXT,
    historico JSONB[], -- Log de mudanças de status
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pedidos_numero ON pedidos(numero_pedido);
CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);
CREATE INDEX idx_pedidos_loja ON pedidos(loja_id);
CREATE INDEX idx_pedidos_status ON pedidos(status);
CREATE INDEX idx_pedidos_datas ON pedidos(data_retirada, data_devolucao_prevista);

-- Itens do pedido
CREATE TABLE pedidos_itens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pedido_id UUID REFERENCES pedidos(id) ON DELETE CASCADE,
    estoque_id UUID REFERENCES estoque(id),
    produto_id UUID REFERENCES produtos(id),
    
    quantidade INTEGER DEFAULT 1,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    
    -- Vistoria
    condicao_retirada VARCHAR(30),
    condicao_devolucao VARCHAR(30),
    observacoes_devolucao TEXT,
    multa_dano DECIMAL(10, 2) DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pedidos_itens_pedido ON pedidos_itens(pedido_id);
CREATE INDEX idx_pedidos_itens_estoque ON pedidos_itens(estoque_id);

-- ========================================
-- TABELAS DE ASSINATURAS
-- ========================================

CREATE TABLE planos_assinatura (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    periodicidade VARCHAR(20) NOT NULL, -- 'mensal', 'trimestral', 'anual'
    valor DECIMAL(10, 2) NOT NULL,
    
    -- Benefícios
    quantidade_alugueis_mes INTEGER,
    desconto_percentual DECIMAL(5, 2), -- Desconto em %
    prioridade_agendamento BOOLEAN DEFAULT false,
    frete_gratis BOOLEAN DEFAULT false,
    
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE assinaturas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cliente_id UUID REFERENCES clientes(id) ON DELETE CASCADE,
    plano_id UUID REFERENCES planos_assinatura(id),
    
    status VARCHAR(30) DEFAULT 'ativa', -- 'ativa', 'suspensa', 'cancelada', 'expirada'
    
    data_inicio DATE NOT NULL,
    data_fim DATE,
    data_proxima_cobranca DATE NOT NULL,
    
    -- Uso
    alugueis_utilizados_mes_atual INTEGER DEFAULT 0,
    data_reset_contador DATE,
    
    -- Pagamento
    metodo_pagamento VARCHAR(50),
    ultimo_pagamento_id VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_assinaturas_cliente ON assinaturas(cliente_id);
CREATE INDEX idx_assinaturas_status ON assinaturas(status);
CREATE INDEX idx_assinaturas_proxima_cobranca ON assinaturas(data_proxima_cobranca);

-- ========================================
-- TABELAS DE PROGRAMA DE AFILIADOS
-- ========================================

CREATE TABLE afiliados (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES usuarios(id),
    codigo_afiliado VARCHAR(20) UNIQUE NOT NULL,
    
    nome_completo VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    telefone VARCHAR(20),
    
    -- Dados bancários
    tipo_conta VARCHAR(20), -- 'corrente', 'poupanca'
    banco VARCHAR(100),
    agencia VARCHAR(10),
    conta VARCHAR(20),
    pix VARCHAR(100),
    
    -- Comissões
    taxa_comissao DECIMAL(5, 2) DEFAULT 10.00, -- Porcentagem
    total_comissoes DECIMAL(10, 2) DEFAULT 0,
    total_pago DECIMAL(10, 2) DEFAULT 0,
    saldo DECIMAL(10, 2) DEFAULT 0,
    
    -- Métricas
    total_vendas INTEGER DEFAULT 0,
    total_clientes_indicados INTEGER DEFAULT 0,
    
    status VARCHAR(30) DEFAULT 'ativo', -- 'ativo', 'suspenso', 'inativo'
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_afiliados_codigo ON afiliados(codigo_afiliado);
CREATE INDEX idx_afiliados_email ON afiliados(email);

CREATE TABLE afiliados_conversoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    afiliado_id UUID REFERENCES afiliados(id),
    pedido_id UUID REFERENCES pedidos(id),
    cliente_id UUID REFERENCES clientes(id),
    
    valor_pedido DECIMAL(10, 2) NOT NULL,
    valor_comissao DECIMAL(10, 2) NOT NULL,
    
    status VARCHAR(30) DEFAULT 'pendente', -- 'pendente', 'aprovado', 'pago'
    data_aprovacao TIMESTAMP,
    data_pagamento TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_conversoes_afiliado ON afiliados_conversoes(afiliado_id);
CREATE INDEX idx_conversoes_status ON afiliados_conversoes(status);

-- ========================================
-- TABELAS DE AGENDAMENTO
-- ========================================

CREATE TABLE agendamentos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cliente_id UUID REFERENCES clientes(id),
    loja_id UUID REFERENCES lojas(id),
    
    tipo VARCHAR(30) NOT NULL, -- 'prova', 'retirada', 'devolucao', 'evento'
    
    data_hora TIMESTAMP NOT NULL,
    duracao_minutos INTEGER DEFAULT 30,
    
    status VARCHAR(30) DEFAULT 'agendado', -- 'agendado', 'confirmado', 'realizado', 'cancelado', 'nao_compareceu'
    
    pedido_id UUID REFERENCES pedidos(id),
    produtos_interesse UUID[], -- IDs dos produtos
    
    observacoes TEXT,
    lembrete_enviado BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_agendamentos_cliente ON agendamentos(cliente_id);
CREATE INDEX idx_agendamentos_loja ON agendamentos(loja_id);
CREATE INDEX idx_agendamentos_data ON agendamentos(data_hora);
CREATE INDEX idx_agendamentos_status ON agendamentos(status);

-- ========================================
-- TABELAS DE AVALIAÇÕES
-- ========================================

CREATE TABLE avaliacoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pedido_id UUID REFERENCES pedidos(id),
    cliente_id UUID REFERENCES clientes(id),
    produto_id UUID REFERENCES produtos(id),
    
    nota INTEGER CHECK (nota >= 1 AND nota <= 5),
    comentario TEXT,
    
    -- Aspectos específicos
    qualidade_produto INTEGER CHECK (qualidade_produto >= 1 AND qualidade_produto <= 5),
    atendimento INTEGER CHECK (atendimento >= 1 AND atendimento <= 5),
    experiencia_geral INTEGER CHECK (experiencia_geral >= 1 AND experiencia_geral <= 5),
    
    resposta_empresa TEXT,
    data_resposta TIMESTAMP,
    
    aprovada BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_avaliacoes_produto ON avaliacoes(produto_id);
CREATE INDEX idx_avaliacoes_cliente ON avaliacoes(cliente_id);

-- ========================================
-- TABELAS DE NOTIFICAÇÕES
-- ========================================

CREATE TABLE notificacoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    
    tipo VARCHAR(50) NOT NULL, -- 'pedido', 'pagamento', 'agendamento', 'promocao'
    titulo VARCHAR(255) NOT NULL,
    mensagem TEXT NOT NULL,
    
    lida BOOLEAN DEFAULT false,
    data_leitura TIMESTAMP,
    
    link_acao TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notificacoes_usuario ON notificacoes(usuario_id);
CREATE INDEX idx_notificacoes_lida ON notificacoes(lida) WHERE lida = false;

-- ========================================
-- TABELAS DE ANALYTICS
-- ========================================

CREATE TABLE metricas_diarias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loja_id UUID REFERENCES lojas(id),
    data DATE NOT NULL,
    
    -- Pedidos
    total_pedidos INTEGER DEFAULT 0,
    total_pedidos_confirmados INTEGER DEFAULT 0,
    total_pedidos_cancelados INTEGER DEFAULT 0,
    
    -- Financeiro
    receita_bruta DECIMAL(10, 2) DEFAULT 0,
    receita_liquida DECIMAL(10, 2) DEFAULT 0,
    ticket_medio DECIMAL(10, 2) DEFAULT 0,
    
    -- Estoque
    taxa_ocupacao_estoque DECIMAL(5, 2) DEFAULT 0,
    itens_em_manutencao INTEGER DEFAULT 0,
    
    -- Clientes
    novos_clientes INTEGER DEFAULT 0,
    clientes_recorrentes INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(loja_id, data)
);

CREATE INDEX idx_metricas_loja_data ON metricas_diarias(loja_id, data);

-- ========================================
-- TRIGGERS PARA UPDATED_AT
-- ========================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lojas_updated_at BEFORE UPDATE ON lojas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_produtos_updated_at BEFORE UPDATE ON produtos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_estoque_updated_at BEFORE UPDATE ON estoque
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clientes_updated_at BEFORE UPDATE ON clientes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pedidos_updated_at BEFORE UPDATE ON pedidos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assinaturas_updated_at BEFORE UPDATE ON assinaturas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_afiliados_updated_at BEFORE UPDATE ON afiliados
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agendamentos_updated_at BEFORE UPDATE ON agendamentos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
