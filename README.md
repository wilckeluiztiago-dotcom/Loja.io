# Sistema ERP e E-commerce para Aluguel de Vestuário

![Status](https://img.shields.io/badge/status-development-yellow)
![License](https://img.shields.io/badge/license-MIT-blue)

Sistema completo de gestão (ERP) e e-commerce para empresas de aluguel de vestuário, com arquitetura de microservices, inteligência artificial e suporte multi-lojas.

## 🚀 Características Principais

### E-commerce
- ✅ Catálogo de produtos com busca avançada e filtros
- ✅ Sistema de agendamento para provas e retiradas
- ✅ Assinaturas recorrentes com planos flexíveis
- ✅ Programa de afiliados integrado
- ✅ Recomendações personalizadas por IA
- ✅ Checkout com múltiplas formas de pagamento

### ERP
- ✅ Dashboard com KPIs e métricas em tempo real
- ✅ Gestão completa de pedidos com workflow automatizado
- ✅ Controle de estoque multi-lojas
- ✅ Gestão de clientes e histórico
- ✅ Relatórios e analytics avançados
- ✅ Sistema de multi-lojas com visão centralizada

### Inteligência Artificial
- ✅ **Recomendação Personalizada**: Sistema colaborativo baseado em histórico de aluguéis
- ✅ **Otimização de Preços**: Precificação dinâmica baseada em demanda e ocupação
- ✅ **Previsão de Demanda**: Análise preditiva para planejamento de estoque

## 🏗️ Arquitetura

### Stack Tecnológico

**Backend (Node.js)**
- Express.js para APIs REST
- PostgreSQL para banco de dados
- Redis para cache
- RabbitMQ para mensageria
- JWT para autenticação

**IA/ML (Python)**
- FastAPI para APIs
- scikit-learn para machine learning
- TensorFlow para deep learning
- Pandas/NumPy para processamento de dados

**Frontend (React)**
- React 18 com TypeScript
- TailwindCSS para estilização
- React Query para gerenciamento de estado
- Recharts para visualizações

**DevOps**
- Docker e Docker Compose
- Nginx como reverse proxy
- PM2 para gerenciamento de processos

### Microservices

```
┌─────────────────────────────────────────────────────┐
│                   API Gateway (3000)                │
│          Autenticação, Rate Limiting, Proxy         │
└──────────────────┬──────────────────────────────────┘
                   │
      ┌────────────┼────────────────────┬──────────┐
      │            │                    │          │
┌─────▼─────┐ ┌───▼─────┐ ┌──────────▼─┐  ┌─────▼────┐
│   Auth    │ │Produtos │ │  Pedidos   │  │ IA/ML    │
│  (3001)   │ │ (3002)  │ │  (3003)    │  │ (8000)   │
└───────────┘ └─────────┘ └────────────┘  └──────────┘
      │            │              │              │
      └────────────┴──────────────┴──────────────┘
                         │
               ┌─────────▼──────────┐
               │   PostgreSQL       │
               │   Redis            │
               │   RabbitMQ         │
               └────────────────────┘
```

**Serviços Disponíveis:**
1. **API Gateway** (`:3000`) - Ponto de entrada único
2. **Auth Service** (`:3001`) - Autenticação e autorização
3. **Produtos Service** (`:3002`) - Gestão de produtos e estoque
4. **Pedidos Service** (`:3003`) - Gestão de pedidos e workflow
5. **Assinaturas Service** (`:3004`) - Planos recorrentes
6. **Afiliados Service** (`:3005`) - Programa de parceiros
7. **Agendamento Service** (`:3006`) - Provas e eventos
8. **Lojas Service** (`:3007`) - Multi-lojas
9. **Analytics Service** (`:3008`) - Métricas e relatórios
10. **IA Service** (`:8000`) - Machine Learning e IA

## 📦 Instalação e Execução

### Pré-requisitos
- Docker e Docker Compose
- Node.js 20+ (para desenvolvimento local)
- Python 3.11+ (para desenvolvimento local)

### Executar com Docker

```bash
# 1. Clone o repositório
cd /home/luiztiagowilcke188/"Área de trabalho"/Projetos/ErpVestuario

# 2. Configure as variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com suas configurações

# 3. Inicie todos os serviços
docker-compose up -d

# 4. Aguarde a inicialização (pode levar alguns minutos na primeira vez)

# 5. Acesse os serviços:
# - E-commerce: http://localhost:5173
# - API Gateway: http://localhost:3000
# - RabbitMQ Management: http://localhost:15672 (user: erp_user, pass: erp_password_2024)
```

### Executar em Modo Desenvolvimento

```bash
# Backend - API Gateway
cd services/api-gateway
npm install
npm run dev

# Backend - Auth Service
cd services/auth-service
npm install
npm run dev

# Backend - Produtos Service
cd services/produtos-service
npm install
npm run dev

# Backend - Pedidos Service
cd services/pedidos-service
npm install
npm run dev

# IA Service
cd services/ia-service
pip install -r requirements.txt
python main.py

# Frontend
cd frontend
npm install
npm run dev
```

## 📊 Banco de Dados

### Schema Principal

O banco de dados PostgreSQL contém 20+ tabelas organizadas em módulos:

- **Autenticação**: `usuarios`
- **Multi-lojas**: `lojas`, `usuarios_lojas`
- **Produtos**: `categorias`, `produtos`, `estoque`
- **Clientes**: `clientes`
- **Pedidos**: `pedidos`, `pedidos_itens`
- **Assinaturas**: `planos_assinatura`, `assinaturas`
- **Afiliados**: `afiliados`, `afiliados_conversoes`
- **Agendamento**: `agendamentos`
- **Analytics**: `avaliacoes`, `notificacoes`, `metricas_diarias`

### Dados Iniciais

O sistema vem com dados de seed incluindo:
- 5 usuários de teste (admin, gerentes, vendedores, clientes)
- 3 lojas (Centro, Shopping Norte, Jardins)
- 5 categorias de produtos
- 5 produtos de exemplo (ternos, smokings, vestidos)
- Estoque distribuído entre lojas
- 2 afiliados de exemplo
- 3 planos de assinatura

**Login de teste:**
- Admin: `admin@erpvestuario.com` / Senha: `Test@123`
- Cliente: `ana.costa@example.com` / Senha: `Test@123`

## 🤖 APIs de Inteligência Artificial

### Recomendações Personalizadas

```bash
POST /api/ia/recomendacoes
{
  "cliente_id": "uuid",
  "limite": 10,
  "categoria_id": "uuid" # opcional
}
```

**Resposta:**
```json
{
  "cliente_id": "...",
  "recomendacoes": [
    {
      "id": "...",
      "nome": "Terno Slim Fit Azul Marinho",
      "preco_diaria": 89.90,
      "imagens": ["..."],
      "avaliacao_media": 4.8
    }
  ],
  "total": 10
}
```

### Otimização de Preços

```bash
POST /api/ia/precificacao/otimizar
{
  "produto_id": "uuid",
  "periodo_dias": 7
}
```

**Resposta:**
```json
{
  "produto_id": "...",
  "preco_atual": 89.90,
  "preco_sugerido": 97.90,
  "variacao_percentual": 8.9,
  "metricas": {
    "demanda_recente": 15,
    "taxa_ocupacao": 78.5,
    "preco_medio_categoria": 85.00,
    "fator_demanda": 1.15,
    "fator_ocupacao": 1.31,
    "fator_mercado": 1.0
  },
  "recomendacao": "Aumentar preço em 8.9% para maximizar receita devido à alta demanda."
}
```

### Previsão de Demanda

```bash
POST /api/ia/demanda/prever
{
  "produto_id": "uuid",
  "dias_futuro": 30,
  "loja_id": "uuid" # opcional
}
```

**Resposta:**
```json
{
  "produto_id": "...",
  "periodo": "30 dias",
  "previsoes": [
    {
      "data": "2024-12-01",
      "demanda_prevista": 2.5,
      "dia_semana": "Sunday"
    }
  ],
  "estatisticas": {
    "demanda_total": 68.5,
    "demanda_media_diaria": 2.28,
    "pico_demanda": 4.2,
    "dia_pico": "2024-12-15"
  }
}
```

## 📝 APIs Principais

### Autenticação

```bash
# Registro
POST /api/auth/registro
{
  "nome": "João Silva",
  "email": "joao@example.com",
  "senha": "senha123",
  "tipo_usuario": "cliente"
}

# Login
POST /api/auth/login
{
  "email": "joao@example.com",
  "senha": "senha123"
}

# Validar Token
GET /api/auth/validar
Headers: Authorization: Bearer <token>
```

### Produtos

```bash
# Catálogo público
GET /api/produtos/catalogo?categoria=uuid&genero=masculino&limite=20&pagina=1

# Detalhe do produto
GET /api/produtos/:id

# Busca textual
POST /api/produtos/buscar
{
  "termo": "terno azul",
  "limite": 20
}

# Verificar disponibilidade
POST /api/produtos/:id/disponibilidade
{
  "data_inicio": "2024-12-01",
  "data_fim": "2024-12-05",
  "loja_id": "uuid",
  "tamanho": "42",
  "cor": "azul marinho"
}
```

### Pedidos

```bash
# Criar pedido
POST /api/pedidos
{
  "cliente_id": "uuid",
  "loja_id": "uuid",
  "data_retirada": "2024-12-01",
  "data_devolucao_prevista": "2024-12-05",
  "tipo_entrega": "retirada_loja",
  "metodo_pagamento": "credito",
  "itens": [
    {
      "produto_id": "uuid",
      "quantidade": 1,
      "preco_unitario": 89.90
    }
  ]
}

# Atualizar status
PATCH /api/pedidos/:id/status
{
  "status": "confirmado",
  "observacao": "Pedido confirmado pelo cliente"
}

# Processar devolução
POST /api/pedidos/:id/devolver
{
  "itens_avaliacao": [
    {
      "item_id": "uuid",
      "condicao": "excelente",
      "observacoes": "Produto em perfeito estado",
      "multa": 0
    }
  ]
}
```

## 🧪 Testes

```bash
# Testes unitários dos serviços
cd services/auth-service && npm test
cd services/produtos-service && npm test
cd services/pedidos-service && npm test

# Testes do serviço de IA
cd services/ia-service && python -m pytest

# Testes E2E do frontend
cd frontend && npm test
```

## 📈 Monitoramento

- **Health Checks**: Cada serviço expõe `/health` para verificação
- **Logs**: Centralizados via Docker Compose
- **Métricas**: Analytics service coleta e processa KPIs

```bash
# Verificar status dos serviços
curl http://localhost:3000/health  # API Gateway
curl http://localhost:3001/health  # Auth Service
curl http://localhost:3002/health  # Produtos Service
curl http://localhost:8000/health  # IA Service
```

## 🔐 Segurança

- ✅ Autenticação JWT com expiração configurável
- ✅ Rate limiting no API Gateway
- ✅ Helmet.js para segurança HTTP
- ✅ CORS configurado
- ✅ Senhas hasheadas com bcrypt
- ✅ Sanitização de inputs com Joi
- ✅ Variáveis de ambiente para secrets

## 🚢 Deploy em Produção

### Recomendações

1. **Banco de Dados**: Use PostgreSQL gerenciado (AWS RDS, Google Cloud SQL)
2. **Cache**: Redis gerenciado (AWS ElastiCache, Redis Cloud)
3. **Mensageria**: RabbitMQ Cloud ou Amazon MQ
4. **Container Orchestration**: Kubernetes ou AWS ECS
5. **CDN**: CloudFront ou Cloudflare para assets estáticos
6. **Storage**: S3 para uploads de imagens
7. **Monitoramento**: DataDog, New Relic ou Prometheus + Grafana

### Variáveis de Ambiente de Produção

Atualize o `.env` com:
- Senhas fortes para banco de dados
- JWT_SECRET criptograficamente seguro
- URLs de serviços externos (SMTP, pagamento, storage)
- Credenciais de APIs (Stripe, AWS, etc.)

## 📚 Estrutura de Pastas

```
ErpVestuario/
├── services/
│   ├── api-gateway/          # Gateway principal
│   ├── auth-service/         # Autenticação
│   ├── produtos-service/     # Produtos e estoque
│   ├── pedidos-service/      # Pedidos e workflow
│   ├── assinaturas-service/  # Planos de assinatura
│   ├── afiliados-service/    # Programa de afiliados
│   ├── agendamento-service/  # Agendamentos
│   ├── lojas-service/        # Multi-lojas
│   ├── analytics-service/    # Métricas e KPIs
│   └── ia-service/           # Machine Learning (Python)
├── frontend/                  # React + TypeScript
├── database/
│   ├── schema.sql            # Schema completo
│   └── seeds.sql             # Dados iniciais
├── docs/                      # Documentação adicional
├── docker-compose.yml        # Orquestração
└── .env.example              # Template de variáveis

```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/NovaFuncionalidade`)
3. Commit suas mudanças (`git commit -m 'feat: adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/NovaFuncionalidade`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👥 Autores

Desenvolvido como solução empresarial para gestão de aluguel de vestuário.

## 🆘 Suporte

Para problemas ou dúvidas:
- Abra uma issue no GitHub
- Consulte a documentação em `/docs`
- Verifique os logs com `docker-compose logs -f`

---

**Nota**: Este é um sistema em desenvolvimento ativo. Novas funcionalidades estão sendo adicionadas regularmente.
