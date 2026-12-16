"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const gameService_1 = require("../services/gameService");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateUser, async (_req, res, next) => {
    try {
        const games = await (0, gameService_1.getAvailableGames)();
        res.json({ games });
    }
    catch (error) {
        next(error);
    }
});
router.post('/start', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { gameId } = req.body;
        const session = await (0, gameService_1.startGameSession)(req.user.id, gameId);
        res.status(201).json(session);
    }
    catch (error) {
        next(error);
    }
});
router.post('/guess', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { sessionId, guess } = req.body;
        const result = await (0, gameService_1.submitGuess)(req.user.id, sessionId, guess);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
router.get('/history', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const history = await (0, gameService_1.getGameHistory)(req.user.id, page, limit);
        res.json(history);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=games.js.map