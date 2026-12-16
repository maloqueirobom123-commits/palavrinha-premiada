-- Palavrinha Premiada - Database Schema
-- PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    cpf VARCHAR(14) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'blocked')),
    email_verified BOOLEAN DEFAULT FALSE,
    email_verification_token VARCHAR(255),
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMPTZ,
    login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_cpf ON users(cpf);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

-- ============================================
-- ADMINS
-- ============================================
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'operator' CHECK (role IN ('super_admin', 'manager', 'financial_operator', 'operator')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'blocked')),
    login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login TIMESTAMPTZ,
    created_by UUID REFERENCES admins(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_admins_email ON admins(email);
CREATE INDEX idx_admins_role ON admins(role);

-- ============================================
-- ADMIN PERMISSIONS
-- ============================================
CREATE TABLE admin_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    permission VARCHAR(100) NOT NULL,
    granted_by UUID REFERENCES admins(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(admin_id, permission)
);

CREATE INDEX idx_admin_permissions_admin_id ON admin_permissions(admin_id);

-- ============================================
-- WALLETS
-- ============================================
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
    bonus_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00 CHECK (bonus_balance >= 0),
    total_deposited DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_withdrawn DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_won DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_spent DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wallets_user_id ON wallets(user_id);

-- ============================================
-- WALLET TRANSACTIONS (ledger)
-- ============================================
CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID NOT NULL REFERENCES wallets(id),
    user_id UUID NOT NULL REFERENCES users(id),
    type VARCHAR(30) NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'game_entry', 'prize', 'refund', 'bonus', 'adjustment')),
    amount DECIMAL(15, 2) NOT NULL,
    balance_before DECIMAL(15, 2) NOT NULL,
    balance_after DECIMAL(15, 2) NOT NULL,
    reference_type VARCHAR(30),
    reference_id UUID,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wallet_transactions_wallet_id ON wallet_transactions(wallet_id);
CREATE INDEX idx_wallet_transactions_user_id ON wallet_transactions(user_id);
CREATE INDEX idx_wallet_transactions_type ON wallet_transactions(type);
CREATE INDEX idx_wallet_transactions_created_at ON wallet_transactions(created_at);
CREATE INDEX idx_wallet_transactions_reference ON wallet_transactions(reference_type, reference_id);

-- ============================================
-- PAYMENT PROVIDERS
-- ============================================
CREATE TABLE payment_providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    provider_type VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    config JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- DEPOSITS
-- ============================================
CREATE TABLE deposits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'approved', 'rejected', 'expired', 'cancelled')),
    payment_method VARCHAR(50) NOT NULL DEFAULT 'pix',
    provider_id UUID REFERENCES payment_providers(id),
    external_id VARCHAR(255),
    pix_qr_code TEXT,
    pix_copy_paste TEXT,
    pix_expiration TIMESTAMPTZ,
    proof_url TEXT,
    confirmed_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES admins(id),
    rejected_at TIMESTAMPTZ,
    rejected_by UUID REFERENCES admins(id),
    rejection_reason TEXT,
    webhook_payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deposits_user_id ON deposits(user_id);
CREATE INDEX idx_deposits_status ON deposits(status);
CREATE INDEX idx_deposits_external_id ON deposits(external_id);
CREATE INDEX idx_deposits_created_at ON deposits(created_at);

-- ============================================
-- WITHDRAWALS
-- ============================================
CREATE TABLE withdrawals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'processing', 'completed', 'rejected', 'cancelled')),
    pix_key_type VARCHAR(20) NOT NULL CHECK (pix_key_type IN ('cpf', 'cnpj', 'email', 'phone', 'random')),
    pix_key VARCHAR(255) NOT NULL,
    holder_name VARCHAR(255) NOT NULL,
    holder_cpf VARCHAR(14),
    provider_id UUID REFERENCES payment_providers(id),
    external_id VARCHAR(255),
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES admins(id),
    completed_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    rejected_by UUID REFERENCES admins(id),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_withdrawals_user_id ON withdrawals(user_id);
CREATE INDEX idx_withdrawals_status ON withdrawals(status);
CREATE INDEX idx_withdrawals_created_at ON withdrawals(created_at);

-- ============================================
-- TRANSACTIONS (financial overview)
-- ============================================
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    type VARCHAR(30) NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'game_entry', 'prize', 'refund', 'bonus', 'fee', 'adjustment')),
    amount DECIMAL(15, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'completed',
    reference_type VARCHAR(30),
    reference_id UUID,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_status ON transactions(status);

-- ============================================
-- WORD CATEGORIES
-- ============================================
CREATE TABLE word_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- WORDS
-- ============================================
CREATE TABLE words (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    word VARCHAR(100) NOT NULL,
    category_id UUID REFERENCES word_categories(id),
    difficulty VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert')),
    hint TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    times_used INTEGER DEFAULT 0,
    times_solved INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_words_category_id ON words(category_id);
CREATE INDEX idx_words_difficulty ON words(difficulty);
CREATE INDEX idx_words_is_active ON words(is_active);

-- ============================================
-- GAME SETTINGS
-- ============================================
CREATE TABLE game_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    setting_type VARCHAR(20) NOT NULL DEFAULT 'string' CHECK (setting_type IN ('string', 'number', 'boolean', 'json')),
    description TEXT,
    updated_by UUID REFERENCES admins(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- GAMES (game modes/rooms)
-- ============================================
CREATE TABLE games (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    mode VARCHAR(30) NOT NULL DEFAULT 'classic' CHECK (mode IN ('classic', 'timed', 'challenge', 'tournament')),
    difficulty VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert', 'mixed')),
    entry_fee DECIMAL(15, 2) NOT NULL DEFAULT 0.00 CHECK (entry_fee >= 0),
    max_players INTEGER DEFAULT 1,
    prize_pool DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    prize_rules JSONB DEFAULT '{}',
    max_attempts INTEGER DEFAULT 6,
    time_limit_seconds INTEGER DEFAULT 120,
    word_length INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    created_by UUID REFERENCES admins(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_games_mode ON games(mode);
CREATE INDEX idx_games_is_active ON games(is_active);

-- ============================================
-- GAME SESSIONS
-- ============================================
CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_id UUID NOT NULL REFERENCES games(id),
    user_id UUID NOT NULL REFERENCES users(id),
    word_id UUID NOT NULL REFERENCES words(id),
    status VARCHAR(20) NOT NULL DEFAULT 'playing' CHECK (status IN ('playing', 'won', 'lost', 'abandoned', 'expired')),
    attempts JSONB DEFAULT '[]',
    attempts_count INTEGER DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 6,
    score INTEGER DEFAULT 0,
    entry_fee DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    prize_amount DECIMAL(15, 2) DEFAULT 0.00,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ,
    time_spent_seconds INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_game_sessions_game_id ON game_sessions(game_id);
CREATE INDEX idx_game_sessions_user_id ON game_sessions(user_id);
CREATE INDEX idx_game_sessions_status ON game_sessions(status);
CREATE INDEX idx_game_sessions_created_at ON game_sessions(created_at);

-- ============================================
-- PRIZES
-- ============================================
CREATE TABLE prizes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_session_id UUID REFERENCES game_sessions(id),
    user_id UUID NOT NULL REFERENCES users(id),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    prize_type VARCHAR(30) NOT NULL DEFAULT 'game_win' CHECK (prize_type IN ('game_win', 'bonus', 'tournament', 'promotion')),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'credited', 'cancelled')),
    credited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_prizes_user_id ON prizes(user_id);
CREATE INDEX idx_prizes_status ON prizes(status);
CREATE INDEX idx_prizes_created_at ON prizes(created_at);

-- ============================================
-- NOTIFICATIONS
-- ============================================
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error', 'deposit', 'withdrawal', 'game', 'system')),
    is_read BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- ============================================
-- SUPPORT TICKETS
-- ============================================
CREATE TABLE support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    subject VARCHAR(255) NOT NULL,
    category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('general', 'deposit', 'withdrawal', 'game', 'account', 'technical', 'other')),
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_user', 'resolved', 'closed')),
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    assigned_to UUID REFERENCES admins(id),
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON support_tickets(status);

CREATE TABLE support_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    sender_type VARCHAR(10) NOT NULL CHECK (sender_type IN ('user', 'admin')),
    sender_id UUID NOT NULL,
    message TEXT NOT NULL,
    attachments JSONB DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_support_messages_ticket_id ON support_messages(ticket_id);

-- ============================================
-- AUDIT LOGS
-- ============================================
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_type VARCHAR(10) NOT NULL CHECK (actor_type IN ('admin', 'user', 'system')),
    actor_id UUID,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_type, actor_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- ============================================
-- DEFAULT GAME SETTINGS
-- ============================================
INSERT INTO game_settings (setting_key, setting_value, setting_type, description) VALUES
('min_deposit', '10.00', 'number', 'Valor mínimo de depósito em reais'),
('max_deposit', '5000.00', 'number', 'Valor máximo de depósito em reais'),
('min_withdrawal', '20.00', 'number', 'Valor mínimo de saque em reais'),
('max_withdrawal', '10000.00', 'number', 'Valor máximo de saque em reais'),
('min_entry_fee', '1.00', 'number', 'Valor mínimo de entrada no jogo'),
('max_entry_fee', '100.00', 'number', 'Valor máximo de entrada no jogo'),
('default_max_attempts', '6', 'number', 'Número máximo de tentativas padrão'),
('default_time_limit', '120', 'number', 'Tempo limite padrão em segundos'),
('default_word_length', '5', 'number', 'Tamanho padrão da palavra'),
('prize_multiplier_easy', '1.5', 'number', 'Multiplicador de prêmio para dificuldade fácil'),
('prize_multiplier_medium', '2.0', 'number', 'Multiplicador de prêmio para dificuldade média'),
('prize_multiplier_hard', '3.0', 'number', 'Multiplicador de prêmio para dificuldade difícil'),
('prize_multiplier_expert', '5.0', 'number', 'Multiplicador de prêmio para dificuldade expert'),
('daily_game_limit', '50', 'number', 'Limite diário de partidas por usuário'),
('maintenance_mode', 'false', 'boolean', 'Modo de manutenção do sistema'),
('pix_enabled', 'true', 'boolean', 'PIX habilitado para pagamentos'),
('withdrawal_auto_approve_limit', '100.00', 'number', 'Limite para aprovação automática de saques');

-- ============================================
-- DEFAULT WORD CATEGORIES
-- ============================================
INSERT INTO word_categories (name, description) VALUES
('Animais', 'Palavras relacionadas a animais'),
('Frutas', 'Nomes de frutas'),
('Países', 'Nomes de países'),
('Profissões', 'Nomes de profissões'),
('Esportes', 'Palavras relacionadas a esportes'),
('Cores', 'Nomes de cores'),
('Objetos', 'Objetos do dia a dia'),
('Comida', 'Palavras relacionadas a comida'),
('Natureza', 'Palavras relacionadas à natureza'),
('Tecnologia', 'Palavras do mundo da tecnologia');

-- ============================================
-- DEFAULT WORDS (sample)
-- ============================================
INSERT INTO words (word, category_id, difficulty, hint) VALUES
('GATO', (SELECT id FROM word_categories WHERE name = 'Animais'), 'easy', 'Animal doméstico que mia'),
('LEÃO', (SELECT id FROM word_categories WHERE name = 'Animais'), 'easy', 'Rei da selva'),
('TIGRE', (SELECT id FROM word_categories WHERE name = 'Animais'), 'medium', 'Felino listrado'),
('COBRA', (SELECT id FROM word_categories WHERE name = 'Animais'), 'medium', 'Réptil sem patas'),
('BALEIA', (SELECT id FROM word_categories WHERE name = 'Animais'), 'medium', 'Maior mamífero do mundo'),
('MAÇÃ', (SELECT id FROM word_categories WHERE name = 'Frutas'), 'easy', 'Fruta vermelha ou verde'),
('LIMÃO', (SELECT id FROM word_categories WHERE name = 'Frutas'), 'easy', 'Fruta ácida e verde'),
('MANGA', (SELECT id FROM word_categories WHERE name = 'Frutas'), 'easy', 'Fruta tropical amarela'),
('ABACAXI', (SELECT id FROM word_categories WHERE name = 'Frutas'), 'hard', 'Fruta tropical com coroa'),
('BRASIL', (SELECT id FROM word_categories WHERE name = 'Países'), 'easy', 'País do futebol'),
('JAPÃO', (SELECT id FROM word_categories WHERE name = 'Países'), 'easy', 'País do sol nascente'),
('CHILE', (SELECT id FROM word_categories WHERE name = 'Países'), 'medium', 'País longo da América do Sul'),
('MÉDICO', (SELECT id FROM word_categories WHERE name = 'Profissões'), 'medium', 'Profissional da saúde'),
('PILOTO', (SELECT id FROM word_categories WHERE name = 'Profissões'), 'medium', 'Quem pilota aeronaves'),
('FUTEBOL', (SELECT id FROM word_categories WHERE name = 'Esportes'), 'medium', 'Esporte mais popular do Brasil'),
('TÊNIS', (SELECT id FROM word_categories WHERE name = 'Esportes'), 'easy', 'Esporte com raquete'),
('VERDE', (SELECT id FROM word_categories WHERE name = 'Cores'), 'easy', 'Cor da esperança'),
('AZUL', (SELECT id FROM word_categories WHERE name = 'Cores'), 'easy', 'Cor do céu'),
('PIANO', (SELECT id FROM word_categories WHERE name = 'Objetos'), 'medium', 'Instrumento musical de teclas'),
('NUVEM', (SELECT id FROM word_categories WHERE name = 'Natureza'), 'easy', 'Flutua no céu'),
('CHUVA', (SELECT id FROM word_categories WHERE name = 'Natureza'), 'easy', 'Água que cai do céu'),
('ROBÔ', (SELECT id FROM word_categories WHERE name = 'Tecnologia'), 'easy', 'Máquina autônoma'),
('PIXEL', (SELECT id FROM word_categories WHERE name = 'Tecnologia'), 'medium', 'Menor ponto de uma imagem digital'),
('MOUSE', (SELECT id FROM word_categories WHERE name = 'Tecnologia'), 'easy', 'Dispositivo apontador do computador');

-- ============================================
-- DEFAULT GAME
-- ============================================
INSERT INTO games (name, description, mode, difficulty, entry_fee, max_players, prize_pool, max_attempts, time_limit_seconds, word_length, is_active, prize_rules) VALUES
('Clássico Fácil', 'Modo clássico com palavras fáceis', 'classic', 'easy', 2.00, 1, 0, 6, 180, 5, true, '{"multiplier": 1.5}'),
('Clássico Médio', 'Modo clássico com palavras médias', 'classic', 'medium', 5.00, 1, 0, 6, 120, 5, true, '{"multiplier": 2.0}'),
('Clássico Difícil', 'Modo clássico com palavras difíceis', 'classic', 'hard', 10.00, 1, 0, 6, 90, 5, true, '{"multiplier": 3.0}'),
('Desafio Rápido', 'Acerte a palavra em tempo recorde', 'timed', 'medium', 3.00, 1, 0, 6, 60, 5, true, '{"multiplier": 2.5, "time_bonus": true}');

-- ============================================
-- TRIGGER: auto-update updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_admins_updated_at BEFORE UPDATE ON admins FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_deposits_updated_at BEFORE UPDATE ON deposits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_withdrawals_updated_at BEFORE UPDATE ON withdrawals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_words_updated_at BEFORE UPDATE ON words FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_game_settings_updated_at BEFORE UPDATE ON game_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_games_updated_at BEFORE UPDATE ON games FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_word_categories_updated_at BEFORE UPDATE ON word_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_providers_updated_at BEFORE UPDATE ON payment_providers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
