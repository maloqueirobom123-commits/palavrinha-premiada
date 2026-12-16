"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
const pg_1 = require("pg");
const env_1 = require("./env");
const pool = new pg_1.Pool({
    connectionString: env_1.env.db.connectionString,
    host: env_1.env.db.connectionString ? undefined : env_1.env.db.host,
    port: env_1.env.db.connectionString ? undefined : env_1.env.db.port,
    database: env_1.env.db.connectionString ? undefined : env_1.env.db.name,
    user: env_1.env.db.connectionString ? undefined : env_1.env.db.user,
    password: env_1.env.db.connectionString ? undefined : env_1.env.db.password,
    ssl: env_1.env.db.ssl ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});
pool.on('error', (err) => {
    console.error('Unexpected database pool error:', err);
});
exports.db = {
    query: (text, params) => pool.query(text, params),
    getClient: () => pool.connect(),
    async transaction(callback) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        }
        catch (error) {
            await client.query('ROLLBACK');
            throw error;
        }
        finally {
            client.release();
        }
    },
    pool,
};
exports.default = exports.db;
//# sourceMappingURL=database.js.map