export declare function generateToken(length?: number): string;
export declare function sanitizeString(str: string): string;
export declare function formatCurrency(value: number): string;
export declare function paginate(page?: number, limit?: number): {
    offset: number;
    limit: number;
    page: number;
};
export declare function buildPaginationMeta(total: number, page: number, limit: number): {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
};
export declare function isValidCPF(cpf: string): boolean;
//# sourceMappingURL=helpers.d.ts.map