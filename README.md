# Palavrinha Premiada

Plataforma completa de jogo de palavras com sistema de depósitos, saques, premiações e painel administrativo.

## Arquitetura

```
palavrinha-premiada/
├── backend/          # API Node.js + Express + TypeScript
├── frontend/         # Site dos usuários (React + Vite + Tailwind)
├── admin/            # Painel administrativo (React + Vite + Tailwind)
├── database/         # Schema SQL (PostgreSQL)
├── docker-compose.yml
├── .env.example
└── README.md
```

## Tecnologias

- **Backend**: Node.js, Express, TypeScript, PostgreSQL
- **Frontend**: React 18, Vite, Tailwind CSS, TypeScript
- **Admin**: React 18, Vite, Tailwind CSS, TypeScript
- **Banco de Dados**: PostgreSQL 16
- **Autenticação**: JWT (tokens separados para usuários e administradores)
- **Segurança**: bcrypt, Helmet, CORS, rate limiting, audit logs

## Requisitos

- Node.js 20+
- PostgreSQL 16+
- npm ou yarn

## Instalação Local (Desenvolvimento)

### 1. Clone o repositório

```bash
git clone <url-do-repositorio>
cd palavrinha-premiada
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações:
- Credenciais do banco de dados
- Secrets JWT (gere strings aleatórias seguras)
- Configurações do gateway de pagamento
- Configurações de e-mail SMTP

### 3. Configure o banco de dados

```bash
# Crie o banco
createdb palavrinha_premiada

# Execute o schema
psql -d palavrinha_premiada -f database/schema.sql
```

### 4. Instale dependências e inicie o backend

```bash
cd backend
npm install
npm run db:seed    # Cria o admin padrão
npm run dev        # Inicia em modo desenvolvimento (porta 3000)
```

### 5. Instale e inicie o frontend do usuário

```bash
cd frontend
npm install
npm run dev    # Inicia em http://localhost:5173
```

### 6. Instale e inicie o painel administrativo

```bash
cd admin
npm install
npm run dev    # Inicia em http://localhost:5174
```

## Instalação com Docker

```bash
docker-compose up -d
```

Acesse:
- Site: http://localhost
- Admin: http://localhost:8080
- API: http://localhost:3000

## Credenciais Padrão do Admin

- **Email**: admin@palavrinhapremiada.com.br
- **Senha**: Admin@123456

**IMPORTANTE**: Altere a senha após o primeiro login!

## Configuração para Produção (VPS)

### 1. Servidor

Recomendado: Ubuntu 22.04+ com pelo menos 2GB RAM.

```bash
# Instale dependências do sistema
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx certbot python3-certbot-nginx postgresql nodejs npm

# Instale Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

### 2. Banco de Dados

```bash
sudo -u postgres psql
CREATE DATABASE palavrinha_premiada;
CREATE USER palavrinha WITH PASSWORD 'SUA_SENHA_SEGURA';
GRANT ALL PRIVILEGES ON DATABASE palavrinha_premiada TO palavrinha;
\q

psql -U palavrinha -d palavrinha_premiada -f database/schema.sql
```

### 3. Backend

```bash
cd backend
npm install
npm run build

# Use PM2 para gerenciar o processo
npm install -g pm2
pm2 start dist/index.js --name palavrinha-api
pm2 save
pm2 startup
```

### 4. Frontend e Admin (Build)

```bash
# Frontend
cd frontend
npm install
VITE_API_URL=https://seudominio.com.br/api npm run build

# Admin
cd admin
npm install
VITE_API_URL=https://adm.seudominio.com.br/api npm run build
```

### 5. Configuração do Nginx

**Site principal** (`/etc/nginx/sites-available/palavrinha`):

```nginx
server {
    listen 80;
    server_name seudominio.com.br www.seudominio.com.br;

    root /var/www/palavrinha/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Painel Admin** (`/etc/nginx/sites-available/palavrinha-admin`):

```nginx
server {
    listen 80;
    server_name adm.seudominio.com.br;

    root /var/www/palavrinha/admin/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/palavrinha /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/palavrinha-admin /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 6. SSL (HTTPS)

```bash
sudo certbot --nginx -d seudominio.com.br -d www.seudominio.com.br
sudo certbot --nginx -d adm.seudominio.com.br
```

### 7. DNS

Configure os registros DNS do seu domínio:
- `A` - `seudominio.com.br` -> IP do servidor
- `A` - `www.seudominio.com.br` -> IP do servidor
- `A` - `adm.seudominio.com.br` -> IP do servidor

## Integração PIX (Gateway de Pagamento)

O sistema está preparado para integração com gateways PIX brasileiros. Para configurar:

1. Escolha um provedor (ex: Mercado Pago, PagSeguro, Asaas, OpenPix, etc.)
2. Obtenha as credenciais da API
3. Configure no `.env`:
   ```
   PAYMENT_PROVIDER=asaas  # ou mercadopago, pagseguro, etc.
   PAYMENT_API_KEY=sua_chave_api
   PAYMENT_API_SECRET=seu_secret
   PAYMENT_WEBHOOK_SECRET=secret_do_webhook
   PAYMENT_API_URL=https://api.provedor.com
   ```
4. Implemente os métodos em `backend/src/services/paymentService.ts`
5. Configure o webhook do provedor para: `https://seudominio.com.br/api/webhooks/payment`

**IMPORTANTE**: Em modo sandbox, pagamentos são simulados. Nunca use credenciais de produção em ambiente de desenvolvimento.

## Requisitos Legais

Antes de operar com pagamentos e premiações reais no Brasil, verifique:

- Conformidade com as leis de jogos e apostas aplicáveis
- Registro junto aos órgãos reguladores competentes
- Política de prevenção à lavagem de dinheiro
- Termos de uso e política de privacidade adequados (LGPD)
- Verificação de idade dos usuários
- Limites de responsabilidade e jogo responsável

Este software é uma ferramenta técnica. A responsabilidade pelo cumprimento das leis aplicáveis é do operador.

## API - Endpoints Principais

### Autenticação
- `POST /api/auth/register` - Cadastro
- `POST /api/auth/login` - Login
- `POST /api/auth/forgot-password` - Recuperação de senha
- `POST /api/auth/reset-password` - Redefinir senha
- `GET /api/auth/me` - Dados do usuário
- `PUT /api/auth/profile` - Atualizar perfil
- `PUT /api/auth/change-password` - Alterar senha

### Carteira
- `GET /api/wallet/balance` - Consultar saldo
- `GET /api/wallet/history` - Histórico de movimentações

### Depósitos
- `POST /api/deposits` - Criar depósito
- `GET /api/deposits` - Listar depósitos
- `POST /api/deposits/:id/cancel` - Cancelar depósito pendente

### Saques
- `POST /api/withdrawals` - Solicitar saque
- `GET /api/withdrawals` - Listar saques

### Jogos
- `GET /api/games` - Listar jogos disponíveis
- `POST /api/games/start` - Iniciar partida
- `POST /api/games/guess` - Enviar tentativa
- `GET /api/games/history` - Histórico de partidas

### Suporte
- `POST /api/support/tickets` - Criar ticket
- `GET /api/support/tickets` - Listar tickets
- `GET /api/support/tickets/:id` - Detalhes do ticket
- `POST /api/support/tickets/:id/messages` - Responder ticket

### Notificações
- `GET /api/notifications` - Listar notificações
- `PUT /api/notifications/read-all` - Marcar todas como lidas

### Webhooks
- `POST /api/webhooks/payment` - Webhook do gateway de pagamento

### Admin
- `POST /api/admin/auth/login` - Login admin
- `GET /api/admin/dashboard/stats` - Estatísticas
- `GET /api/admin/dashboard/chart/daily` - Gráficos
- `GET /api/admin/users` - Gerenciar usuários
- `GET /api/admin/deposits` - Gerenciar depósitos
- `POST /api/admin/deposits/:id/approve` - Aprovar depósito
- `POST /api/admin/deposits/:id/reject` - Rejeitar depósito
- `GET /api/admin/withdrawals` - Gerenciar saques
- `POST /api/admin/withdrawals/:id/approve` - Aprovar saque
- `POST /api/admin/withdrawals/:id/reject` - Rejeitar saque
- `GET /api/admin/financial/summary` - Resumo financeiro
- `GET /api/admin/financial/transactions` - Transações
- `GET /api/admin/financial/export` - Exportar CSV
- `GET /api/admin/games` - Gerenciar jogos
- `GET /api/admin/games/words` - Gerenciar palavras
- `GET /api/admin/games/settings` - Configurações do jogo
- `GET /api/admin/admins` - Gerenciar administradores
- `GET /api/admin/audit` - Logs de auditoria
- `GET /api/admin/reports/*` - Relatórios

## Segurança Implementada

- Senhas criptografadas com bcrypt (12 rounds)
- JWT separados para usuários e admins
- Rate limiting em login e rotas gerais
- Proteção contra SQL Injection (queries parametrizadas)
- Headers de segurança (Helmet)
- CORS configurável
- Bloqueio de conta após 5 tentativas de login
- Auditoria de todas as operações administrativas
- Transações SQL para operações financeiras
- Validação de webhooks com HMAC
- Controle de permissões por nível de admin

## Licença

Projeto proprietário. Todos os direitos reservados.
