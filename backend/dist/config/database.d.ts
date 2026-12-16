import { Pool, PoolClient } from 'pg';
export declare const db: {
    query: (text: string, params?: any[]) => Promise<import("pg").QueryResult<any>>;
    getClient: () => Promise<PoolClient>;
    transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T>;
    pool: Pool;
};
export default db;
//# sourceMappingURL=database.d.ts.map