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
async function getRandomWords(difficulty, count, wordLength) {
    let query = 'SELECT * FROM words WHERE is_active = true AND difficulty = $1';
    const params = [difficulty];
    if (wordLength) {
        query += ` AND LENGTH(word) = $${params.length + 1}`;
        params.push(wordLength);
    }
    query += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
    params.push(count);
    const { rows } = await database_1.default.query(query, params);
    if (rows.length === 0) {
        throw new errors_1.AppError('Nenhuma palavra disponível para esta dificuldade', 404);
    }
    return rows;
}
function generateLetterOptions(word, missingIndex) {
    const correctLetter = word[missingIndex].toUpperCase();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const options = new Set([correctLetter]);
    while (options.size < 3) {
        const randLetter = alphabet[Math.floor(Math.random() * alphabet.length)];
        if (randLetter !== correctLetter) {
            options.add(randLetter);
        }
    }
    return Array.from(options).sort(() => Math.random() - 0.5);
}
async function startGameSession(userId, gameId) {
    const { rows: [game] } = await database_1.default.query('SELECT * FROM games WHERE id = $1 AND is_active = true', [gameId]);
    if (!game)
        throw new errors_1.AppError('Jogo não encontrado ou inativo', 404);
    const { rows: [{ count }] } = await database_1.default.query(`SELECT COUNT(*) FROM game_sessions WHERE user_id = $1 AND created_at >= CURRENT_DATE`, [userId]);
    const { rows: [limitSetting] } = await database_1.default.query("SELECT setting_value FROM game_settings WHERE setting_key = 'daily_game_limit'");
    const dailyLimit = limitSetting ? parseInt(limitSetting.setting_value) : 50;
    if (parseInt(count) >= dailyLimit) {
        throw new errors_1.ValidationError('Limite diário de partidas atingido');
    }
    return database_1.default.transaction(async (client) => {
        // Auto-close any stuck playing sessions (inside transaction for safety)
        await client.query("UPDATE game_sessions SET status = 'lost', finished_at = NOW() WHERE user_id = $1 AND status = 'playing'", [userId]);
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
        const wordsPerRound = game.max_attempts || 3;
        const diff = game.difficulty === 'mixed' ? ['easy', 'medium', 'hard'][Math.floor(Math.random() * 3)] : game.difficulty;
        const words = await getRandomWords(diff, wordsPerRound, game.word_length || undefined);
        // Build the sequence of words with missing letters
        const sequence = words.map((w) => {
            const word = w.word.toUpperCase();
            const missingIndex = Math.floor(Math.random() * word.length);
            const options = generateLetterOptions(word, missingIndex);
            return {
                wordId: w.id,
                word,
                missingIndex,
                correctLetter: word[missingIndex],
                options,
            };
        });
        const { rows: [session] } = await client.query(`INSERT INTO game_sessions (game_id, user_id, word_id, max_attempts, entry_fee, status, attempts)
       VALUES ($1, $2, $3, $4, $5, 'playing', $6) RETURNING *`, [gameId, userId, words[0].id, wordsPerRound, game.entry_fee, JSON.stringify({ sequence, currentWord: 0, correctCount: 0 })]);
        await client.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
       VALUES ($1, 'game_entry', $2, 'completed', 'game_session', $3, $4)`, [userId, -parseFloat(game.entry_fee), session.id, `Entrada: ${game.name}`]);
        for (const w of words) {
            await client.query('UPDATE words SET times_used = times_used + 1 WHERE id = $1', [w.id]);
        }
        // Send first word data (without revealing the correct letter)
        const firstWord = sequence[0];
        const displayWord = firstWord.word.split('').map((ch, i) => i === firstWord.missingIndex ? null : ch);
        return {
            sessionId: session.id,
            gameId: session.game_id,
            totalWords: wordsPerRound,
            currentWord: 0,
            correctCount: 0,
            timePerWord: game.time_limit_seconds || 8,
            entryFee: parseFloat(session.entry_fee),
            word: {
                letters: displayWord,
                missingIndex: firstWord.missingIndex,
                options: firstWord.options,
                length: firstWord.word.length,
            },
        };
    });
}
async function submitGuess(userId, sessionId, guess) {
    return database_1.default.transaction(async (client) => {
        const { rows: [session] } = await client.query(`SELECT gs.*, g.time_limit_seconds, g.prize_rules, g.name as game_name, g.entry_fee as game_entry_fee
       FROM game_sessions gs
       JOIN games g ON gs.game_id = g.id
       WHERE gs.id = $1 AND gs.user_id = $2 FOR UPDATE`, [sessionId, userId]);
        if (!session)
            throw new errors_1.AppError('Sessão não encontrada', 404);
        if (session.status !== 'playing')
            throw new errors_1.ValidationError('Esta partida já foi finalizada');
        const gameData = typeof session.attempts === 'string' ? JSON.parse(session.attempts) : session.attempts;
        const { sequence, currentWord, correctCount } = gameData;
        if (currentWord >= sequence.length) {
            throw new errors_1.ValidationError('Todas as palavras já foram respondidas');
        }
        const wordData = sequence[currentWord];
        const normalizedGuess = guess.toUpperCase().trim();
        const isCorrect = normalizedGuess === wordData.correctLetter;
        const newCorrectCount = isCorrect ? correctCount + 1 : correctCount;
        const nextWord = currentWord + 1;
        const isLastWord = nextWord >= sequence.length || !isCorrect;
        // Update game data
        gameData.currentWord = nextWord;
        gameData.correctCount = newCorrectCount;
        let prizeAmount = 0;
        let score = 0;
        let finalStatus = 'playing';
        if (isLastWord) {
            finalStatus = !isCorrect ? 'lost' : (newCorrectCount > 0 ? 'won' : 'lost');
            const prizeRules = session.prize_rules || {};
            const multiplier = parseFloat(prizeRules.multiplier || '2');
            const entryFee = parseFloat(session.game_entry_fee || session.entry_fee);
            if (finalStatus === 'won' && entryFee > 0) {
                const basePerWord = entryFee * multiplier / sequence.length;
                prizeAmount = Math.round(basePerWord * newCorrectCount * 100) / 100;
                score = newCorrectCount * 100;
                if (prizeAmount > 0) {
                    await (0, walletService_1.creditWallet)({
                        userId,
                        type: 'prize',
                        amount: prizeAmount,
                        referenceType: 'game_session',
                        referenceId: sessionId,
                        description: `Prêmio: ${session.game_name}`,
                    }, client);
                    await client.query(`INSERT INTO prizes (game_session_id, user_id, amount, prize_type, status, credited_at)
             VALUES ($1, $2, $3, 'game_win', 'credited', NOW())`, [sessionId, userId, prizeAmount]);
                    await client.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
             VALUES ($1, 'prize', $2, 'completed', 'game_session', $3, $4)`, [userId, prizeAmount, sessionId, `Prêmio: ${session.game_name}`]);
                }
            }
        }
        const elapsed = Math.floor((Date.now() - new Date(session.started_at || session.created_at).getTime()) / 1000);
        const finishedAt = finalStatus !== 'playing' ? new Date() : null;
        await client.query(`UPDATE game_sessions SET attempts = $1, attempts_count = $2, status = $3, score = $4,
       prize_amount = $5, time_spent_seconds = $6, finished_at = $7
       WHERE id = $8`, [JSON.stringify(gameData), nextWord, finalStatus, score, prizeAmount, elapsed, finishedAt, sessionId]);
        // Build response
        const response = {
            correct: isCorrect,
            correctLetter: wordData.correctLetter,
            fullWord: wordData.word,
            currentWord: nextWord,
            totalWords: sequence.length,
            correctCount: newCorrectCount,
            status: finalStatus,
        };
        if (finalStatus !== 'playing') {
            response.score = score;
            response.prizeAmount = prizeAmount;
        }
        // Send next word if still playing
        if (!isLastWord) {
            const nextWordData = sequence[nextWord];
            response.nextWord = {
                letters: nextWordData.word.split('').map((ch, i) => i === nextWordData.missingIndex ? null : ch),
                missingIndex: nextWordData.missingIndex,
                options: nextWordData.options,
                length: nextWordData.word.length,
            };
        }
        return response;
    });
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