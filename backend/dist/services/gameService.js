"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAvailableGames = getAvailableGames;
exports.getRandomWord = getRandomWord;
exports.startGameSession = startGameSession;
exports.submitGuess = submitGuess;
exports.getGameHistory = getGameHistory;
const database_1 = __importDefault(require("../config/database"));
const errors_1 = require("../utils/errors");
const walletService_1 = require("./walletService");
async function getAvailableGames() {
    const { rows } = await database_1.default.query('SELECT * FROM games WHERE is_active = true ORDER BY entry_fee ASC');
    return rows;
}
async function getRandomWord(difficulty, wordLength) {
    let query = 'SELECT * FROM words WHERE is_active = true AND difficulty = $1';
    const params = [difficulty];
    if (wordLength) {
        query += ` AND LENGTH(word) = $${params.length + 1}`;
        params.push(wordLength);
    }
    query += ' ORDER BY RANDOM() LIMIT 1';
    const { rows } = await database_1.default.query(query, params);
    if (rows.length === 0) {
        throw new errors_1.AppError('Nenhuma palavra disponível para esta dificuldade', 404);
    }
    return rows[0];
}
async function startGameSession(userId, gameId) {
    const { rows: [game] } = await database_1.default.query('SELECT * FROM games WHERE id = $1 AND is_active = true', [gameId]);
    if (!game)
        throw new errors_1.AppError('Jogo não encontrado ou inativo', 404);
    // Check daily limit
    const { rows: [{ count }] } = await database_1.default.query(`SELECT COUNT(*) FROM game_sessions WHERE user_id = $1 AND created_at >= CURRENT_DATE`, [userId]);
    const { rows: [limitSetting] } = await database_1.default.query("SELECT setting_value FROM game_settings WHERE setting_key = 'daily_game_limit'");
    const dailyLimit = limitSetting ? parseInt(limitSetting.setting_value) : 50;
    if (parseInt(count) >= dailyLimit) {
        throw new errors_1.ValidationError('Limite diário de partidas atingido');
    }
    // Check active sessions
    const { rows: activeSessions } = await database_1.default.query("SELECT id FROM game_sessions WHERE user_id = $1 AND status = 'playing'", [userId]);
    if (activeSessions.length > 0) {
        throw new errors_1.ValidationError('Você já tem uma partida em andamento');
    }
    return database_1.default.transaction(async (client) => {
        // Debit entry fee
        if (parseFloat(game.entry_fee) > 0) {
            await (0, walletService_1.debitWallet)({
                userId,
                type: 'game_entry',
                amount: parseFloat(game.entry_fee),
                referenceType: 'game',
                referenceId: gameId,
                description: `Entrada: ${game.name}`,
            });
        }
        // Select word
        const diff = game.difficulty === 'mixed' ? ['easy', 'medium', 'hard'][Math.floor(Math.random() * 3)] : game.difficulty;
        const word = await getRandomWord(diff, game.word_length || undefined);
        const { rows: [session] } = await client.query(`INSERT INTO game_sessions (game_id, user_id, word_id, max_attempts, entry_fee, status)
       VALUES ($1, $2, $3, $4, $5, 'playing') RETURNING *`, [gameId, userId, word.id, game.max_attempts, game.entry_fee]);
        // Record transaction
        await client.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
       VALUES ($1, 'game_entry', $2, 'completed', 'game_session', $3, $4)`, [userId, -parseFloat(game.entry_fee), session.id, `Entrada: ${game.name}`]);
        // Increment word usage
        await client.query('UPDATE words SET times_used = times_used + 1 WHERE id = $1', [word.id]);
        return {
            sessionId: session.id,
            gameId: session.game_id,
            wordLength: word.word.length,
            maxAttempts: session.max_attempts,
            entryFee: parseFloat(session.entry_fee),
            timeLimit: game.time_limit_seconds,
        };
    });
}
async function submitGuess(userId, sessionId, guess) {
    return database_1.default.transaction(async (client) => {
        const { rows: [session] } = await client.query(`SELECT gs.*, w.word as target_word, g.time_limit_seconds, g.prize_rules, g.name as game_name
       FROM game_sessions gs
       JOIN words w ON gs.word_id = w.id
       JOIN games g ON gs.game_id = g.id
       WHERE gs.id = $1 AND gs.user_id = $2 FOR UPDATE`, [sessionId, userId]);
        if (!session)
            throw new errors_1.AppError('Sessão não encontrada', 404);
        if (session.status !== 'playing')
            throw new errors_1.ValidationError('Esta partida já foi finalizada');
        const targetWord = session.target_word.toUpperCase();
        const normalizedGuess = guess.toUpperCase().trim();
        if (normalizedGuess.length !== targetWord.length) {
            throw new errors_1.ValidationError(`A palavra deve ter ${targetWord.length} letras`);
        }
        // Check time limit
        const elapsed = Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000);
        if (session.time_limit_seconds && elapsed > session.time_limit_seconds) {
            await client.query("UPDATE game_sessions SET status = 'expired', finished_at = NOW(), time_spent_seconds = $1 WHERE id = $2", [elapsed, sessionId]);
            return { status: 'expired', message: 'Tempo esgotado', word: targetWord };
        }
        // Evaluate guess
        const result = evaluateGuess(normalizedGuess, targetWord);
        const attempts = session.attempts || [];
        attempts.push({ guess: normalizedGuess, result, timestamp: new Date().toISOString() });
        const attemptsCount = session.attempts_count + 1;
        const isCorrect = normalizedGuess === targetWord;
        const isLastAttempt = attemptsCount >= session.max_attempts;
        const finalStatus = isCorrect ? 'won' : isLastAttempt ? 'lost' : 'playing';
        let prizeAmount = 0;
        let score = 0;
        if (isCorrect) {
            const prizeRules = session.prize_rules || {};
            const multiplier = parseFloat(prizeRules.multiplier || '2');
            prizeAmount = parseFloat(session.entry_fee) * multiplier;
            score = calculateScore(attemptsCount, session.max_attempts, elapsed, session.time_limit_seconds);
            if (prizeAmount > 0) {
                await (0, walletService_1.creditWallet)({
                    userId,
                    type: 'prize',
                    amount: prizeAmount,
                    referenceType: 'game_session',
                    referenceId: sessionId,
                    description: `Prêmio: ${session.game_name}`,
                });
                await client.query(`INSERT INTO prizes (game_session_id, user_id, amount, prize_type, status, credited_at)
           VALUES ($1, $2, $3, 'game_win', 'credited', NOW())`, [sessionId, userId, prizeAmount]);
                await client.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
           VALUES ($1, 'prize', $2, 'completed', 'game_session', $3, $4)`, [userId, prizeAmount, sessionId, `Prêmio: ${session.game_name}`]);
            }
            await client.query('UPDATE words SET times_solved = times_solved + 1 WHERE id = $1', [session.word_id]);
        }
        await client.query(`UPDATE game_sessions SET attempts = $1, attempts_count = $2, status = $3, score = $4,
       prize_amount = $5, time_spent_seconds = $6, finished_at = CASE WHEN $3 != 'playing' THEN NOW() ELSE NULL END
       WHERE id = $7`, [JSON.stringify(attempts), attemptsCount, finalStatus, score, prizeAmount, elapsed, sessionId]);
        return {
            guess: normalizedGuess,
            result,
            attemptsCount,
            maxAttempts: session.max_attempts,
            status: finalStatus,
            score: isCorrect ? score : 0,
            prizeAmount: isCorrect ? prizeAmount : 0,
            word: finalStatus !== 'playing' ? targetWord : undefined,
        };
    });
}
function evaluateGuess(guess, target) {
    const result = [];
    const targetLetters = target.split('');
    const remaining = [...targetLetters];
    // First pass: mark correct positions
    for (let i = 0; i < guess.length; i++) {
        if (guess[i] === target[i]) {
            result.push({ letter: guess[i], status: 'correct' });
            remaining[i] = '';
        }
        else {
            result.push({ letter: guess[i], status: 'absent' });
        }
    }
    // Second pass: mark present letters
    for (let i = 0; i < guess.length; i++) {
        if (result[i].status === 'correct')
            continue;
        const idx = remaining.indexOf(guess[i]);
        if (idx !== -1) {
            result[i].status = 'present';
            remaining[idx] = '';
        }
    }
    return result;
}
function calculateScore(attempts, maxAttempts, timeSpent, timeLimit) {
    const attemptBonus = Math.max(0, (maxAttempts - attempts + 1) * 100);
    const timeBonus = timeLimit > 0 ? Math.max(0, Math.floor(((timeLimit - timeSpent) / timeLimit) * 200)) : 100;
    return attemptBonus + timeBonus;
}
async function getGameHistory(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const [{ rows }, { rows: countRows }] = await Promise.all([
        database_1.default.query(`SELECT gs.*, g.name as game_name, g.mode, g.difficulty as game_difficulty
       FROM game_sessions gs JOIN games g ON gs.game_id = g.id
       WHERE gs.user_id = $1 ORDER BY gs.created_at DESC LIMIT $2 OFFSET $3`, [userId, limit, offset]),
        database_1.default.query('SELECT COUNT(*) FROM game_sessions WHERE user_id = $1', [userId]),
    ]);
    return {
        sessions: rows,
        total: parseInt(countRows[0].count),
        page,
        limit,
        totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    };
}
//# sourceMappingURL=gameService.js.map