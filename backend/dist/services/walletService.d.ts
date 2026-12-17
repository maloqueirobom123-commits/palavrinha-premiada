import { PoolClient } from 'pg';
interface WalletTransactionParams {
    userId: string;
    type: 'deposit' | 'withdrawal' | 'game_entry' | 'prize' | 'refund' | 'bonus' | 'adjustment';
    amount: number;
    referenceType?: string;
    referenceId?: string;
    description?: string;
}
export declare function getOrCreateWallet(userId: string, client?: PoolClient): Promise<any>;
export declare function getBalance(userId: string): Promise<{
    balance: number;
    bonusBalance: number;
}>;
export declare function creditWallet(params: WalletTransactionParams, existingClient?: PoolClient): Promise<any>;
export declare function debitWallet(params: WalletTransactionParams): Promise<any>;
export declare function getWalletHistory(userId: string, page?: number, limit?: number, type?: string): Promise<{
    transactions: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}>;
export {};
//# sourceMappingURL=walletService.d.ts.map