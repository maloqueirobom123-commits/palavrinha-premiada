import { PoolClient } from 'pg';
import db from '../config/database';
import { AppError, ValidationError } from '../utils/errors';

interface WalletTransactionParams {
  userId: string;
  type: 'deposit' | 'withdrawal' | 'game_entry' | 'prize' | 'refund' | 'bonus' | 'adjustment';
  amount: number;
  referenceType?: string;
  referenceId?: string;
  description?: string;
}

export async function getOrCreateWallet(userId: string, client?: PoolClient) {
  const queryFn = client || db;
  const { rows } = await queryFn.query(
    'SELECT * FROM wallets WHERE user_id = $1',
    [userId]
  );

  if (rows.length > 0) return rows[0];

  const { rows: newRows } = await queryFn.query(
    'INSERT INTO wallets (user_id) VALUES ($1) RETURNING *',
    [userId]
  );
  return newRows[0];
}

export async function getBalance(userId: string): Promise<{ balance: number; bonusBalance: number }> {
  const wallet = await getOrCreateWallet(userId);
  return {
    balance: parseFloat(wallet.balance),
    bonusBalance: parseFloat(wallet.bonus_balance),
  };
}

export async function creditWallet(params: WalletTransactionParams, existingClient?: PoolClient): Promise<any> {
  if (params.amount <= 0) {
    throw new ValidationError('Valor deve ser positivo');
  }

  const run = async (client: PoolClient) => {
    const { rows: [wallet] } = await client.query(
      'SELECT * FROM wallets WHERE user_id = $1 FOR UPDATE',
      [params.userId]
    );

    if (!wallet) {
      throw new AppError('Carteira não encontrada', 404);
    }

    const balanceBefore = parseFloat(wallet.balance);
    const balanceAfter = balanceBefore + params.amount;

    const updateField = params.type === 'deposit' ? 'total_deposited' : 'total_won';
    await client.query(
      `UPDATE wallets SET balance = $1, ${updateField} = ${updateField} + $2, updated_at = NOW() WHERE user_id = $3`,
      [balanceAfter, params.amount, params.userId]
    );

    const { rows: [transaction] } = await client.query(
      `INSERT INTO wallet_transactions (wallet_id, user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [wallet.id, params.userId, params.type, params.amount, balanceBefore, balanceAfter,
       params.referenceType || null, params.referenceId || null, params.description || null]
    );

    return { wallet: { ...wallet, balance: balanceAfter }, transaction };
  };

  if (existingClient) return run(existingClient);
  return db.transaction(run);
}

export async function debitWallet(params: WalletTransactionParams): Promise<any> {
  if (params.amount <= 0) {
    throw new ValidationError('Valor deve ser positivo');
  }

  return db.transaction(async (client) => {
    const { rows: [wallet] } = await client.query(
      'SELECT * FROM wallets WHERE user_id = $1 FOR UPDATE',
      [params.userId]
    );

    if (!wallet) {
      throw new AppError('Carteira não encontrada', 404);
    }

    const balanceBefore = parseFloat(wallet.balance);
    if (balanceBefore < params.amount) {
      throw new ValidationError('Saldo insuficiente');
    }

    const balanceAfter = balanceBefore - params.amount;
    const updateField = params.type === 'withdrawal' ? 'total_withdrawn' : 'total_spent';

    await client.query(
      `UPDATE wallets SET balance = $1, ${updateField} = ${updateField} + $2, updated_at = NOW() WHERE user_id = $3`,
      [balanceAfter, params.amount, params.userId]
    );

    const { rows: [transaction] } = await client.query(
      `INSERT INTO wallet_transactions (wallet_id, user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [wallet.id, params.userId, params.type, -params.amount, balanceBefore, balanceAfter,
       params.referenceType || null, params.referenceId || null, params.description || null]
    );

    return { wallet: { ...wallet, balance: balanceAfter }, transaction };
  });
}

export async function getWalletHistory(userId: string, page: number = 1, limit: number = 20, type?: string) {
  const offset = (page - 1) * limit;
  let query = 'SELECT * FROM wallet_transactions WHERE user_id = $1';
  let countQuery = 'SELECT COUNT(*) FROM wallet_transactions WHERE user_id = $1';
  const queryParams: any[] = [userId];
  const countParams: any[] = [userId];

  if (type) {
    query += ` AND type = $${queryParams.length + 1}`;
    countQuery += ` AND type = $${countParams.length + 1}`;
    queryParams.push(type);
    countParams.push(type);
  }

  query += ` ORDER BY created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
  queryParams.push(limit, offset);

  const [{ rows }, { rows: countRows }] = await Promise.all([
    db.query(query, queryParams),
    db.query(countQuery, countParams),
  ]);

  return {
    transactions: rows,
    total: parseInt(countRows[0].count),
    page,
    limit,
    totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
  };
}
