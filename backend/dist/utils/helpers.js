"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateToken = generateToken;
exports.sanitizeString = sanitizeString;
exports.formatCurrency = formatCurrency;
exports.paginate = paginate;
exports.buildPaginationMeta = buildPaginationMeta;
exports.isValidCPF = isValidCPF;
const crypto_1 = __importDefault(require("crypto"));
function generateToken(length = 32) {
    return crypto_1.default.randomBytes(length).toString('hex');
}
function sanitizeString(str) {
    return str.replace(/[<>&"']/g, (char) => {
        const entities = {
            '<': '&lt;',
            '>': '&gt;',
            '&': '&amp;',
            '"': '&quot;',
            "'": '&#x27;',
        };
        return entities[char] || char;
    });
}
function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(value);
}
function paginate(page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const offset = (safePage - 1) * safeLimit;
    return { offset, limit: safeLimit, page: safePage };
}
function buildPaginationMeta(total, page, limit) {
    return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
    };
}
function isValidCPF(cpf) {
    const cleaned = cpf.replace(/\D/g, '');
    if (cleaned.length !== 11)
        return false;
    if (/^(\d)\1{10}$/.test(cleaned))
        return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        sum += parseInt(cleaned.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10)
        remainder = 0;
    if (remainder !== parseInt(cleaned.charAt(9)))
        return false;
    sum = 0;
    for (let i = 0; i < 10; i++) {
        sum += parseInt(cleaned.charAt(i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10)
        remainder = 0;
    if (remainder !== parseInt(cleaned.charAt(10)))
        return false;
    return true;
}
//# sourceMappingURL=helpers.js.map