"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const walletService_1 = require("../services/walletService");
const router = (0, express_1.Router)();
router.get('/balance', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const balance = await (0, walletService_1.getBalance)(req.user.id);
        res.json(balance);
    }
    catch (error) {
        next(error);
    }
});
router.get('/history', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const type = req.query.type;
        const history = await (0, walletService_1.getWalletHistory)(req.user.id, page, limit, type);
        res.json(history);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=wallet.js.map