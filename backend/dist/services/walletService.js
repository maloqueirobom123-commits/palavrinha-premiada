"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrCreateWallet = getOrCreateWallet;
exports.getBalance = getBalance;
exports.creditWallet = creditWallet;
exports.debitWallet = debitWallet;
exports.getWalletHistory = getWalletHistory;
const database_1 = __importDefault(require("../config/database"));
const errors_1 = require("../utils/errors");
async function getOrCreateWallet(userId, client) {
    const queryFn = client || database_1.default;
    const { rows } = await queryFn.query('SELECT * FROM wallets WHERE user_id = $1', [userId]);
    if (rows.length > 0)
        return rows[0];
    const { rows: newRows } = await queryFn.query('INSERT INTO wallets (user_id) VALUES ($1) RETURNING *', [userId]);
    return newRows[0];
}
async function getBalance(userId) {
    const wallet = await getOrCreateWallet(userId);
    return {
        balance: parseFloat(wallet.balance),
        bonusBalance: parseFloat(wallet.bonus_balance),
    };
}
async function creditWallet(params, existingClient) {
    if (params.amount <= 0) {
        throw new errors_1.ValidationError('Valor deve ser positivo');
    }
    const run = async (client) => {
        const { rows: [wallet] } = await client.query('SELECT * FROM wallets WHERE user_id = $1 FOR UPDATE', [params.userId]);
        if (!wallet) {
            throw new errors_1.AppError('Carteira não encontrada', 404);
        }
        const balanceBefore = parseFloat(wallet.balance);
        const balanceAfter = balanceBefore + params.amount;
        const updateField = params.type === 'deposit' ? 'total_deposited' : 'total_won';
        await client.query(`UPDATE wallets SET balance = $1, ${updateField} = ${updateField} + $2, updated_at = NOW() WHERE user_id = $3`, [balanceAfter, params.amount, params.userId]);
        const { rows: [transaction] } = await client.query(`INSERT INTO wallet_transactions (wallet_id, user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`, [wallet.id, params.userId, params.type, params.amount, balanceBefore, balanceAfter,
            params.referenceType || null, params.referenceId || null, params.description || null]);
        return { wallet: { ...wallet, balance: balanceAfter }, transaction };
    };
    if (existingClient)
        return run(existingClient);
    return database_1.default.transaction(run);
}
async function debitWallet(params) {
    if (params.amount <= 0) {
        throw new errors_1.ValidationError('Valor deve ser positivo');
    }
    return database_1.default.transaction(async (client) => {
        const { rows: [wallet] } = await client.query('SELECT * FROM wallets WHERE user_id = $1 FOR UPDATE', [params.userId]);
        if (!wallet) {
            throw new errors_1.AppError('Carteira não encontrada', 404);
        }
        const balanceBefore = parseFloat(wallet.balance);
        if (balanceBefore < params.amount) {
            throw new errors_1.ValidationError('Saldo insuficiente');
        }
        const balanceAfter = balanceBefore - params.amount;
        const updateField = params.type === 'withdrawal' ? 'total_withdrawn' : 'total_spent';
        await client.query(`UPDATE wallets SET balance = $1, ${updateField} = ${updateField} + $2, updated_at = NOW() WHERE user_id = $3`, [balanceAfter, params.amount, params.userId]);
        const { rows: [transaction] } = await client.query(`INSERT INTO wallet_transactions (wallet_id, user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`, [wallet.id, params.userId, params.type, -params.amount, balanceBefore, balanceAfter,
            params.referenceType || null, params.referenceId || null, params.description || null]);
        return { wallet: { ...wallet, balance: balanceAfter }, transaction };
    });
}
async function getWalletHistory(userId, page = 1, limit = 20, type) {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM wallet_transactions WHERE user_id = $1';
    let countQuery = 'SELECT COUNT(*) FROM wallet_transactions WHERE user_id = $1';
    const queryParams = [userId];
    const countParams = [userId];
    if (type) {
        query += ` AND type = $${queryParams.length + 1}`;
        countQuery += ` AND type = $${countParams.length + 1}`;
        queryParams.push(type);
        countParams.push(type);
    }
    query += ` ORDER BY created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
    queryParams.push(limit, offset);
    const [{ rows }, { rows: countRows }] = await Promise.all([
        database_1.default.query(query, queryParams),
        database_1.default.query(countQuery, countParams),
    ]);
    return {
        transactions: rows,
        total: parseInt(countRows[0].count),
        page,
        limit,
        totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    };
}
//# sourceMappingURL=walletService.js.map