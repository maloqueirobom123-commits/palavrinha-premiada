export interface PixCharge {
    externalId: string;
    qrCode: string;
    copyPaste: string;
    expiresAt: Date;
}
export interface PaymentWebhookData {
    externalId: string;
    status: string;
    amount: number;
    paidAt?: string;
}
export declare function validateWebhookSignature(payload: string, signature: string): boolean;
export declare function validateWebhookIp(ip: string): boolean;
export declare function createPixCharge(amount: number, description: string, externalRef: string): Promise<PixCharge>;
export declare function processPixTransfer(amount: number, pixKey: string, pixKeyType: string, description: string): Promise<{
    externalId: string;
    status: string;
}>;
export declare function getPixupBalance(): Promise<{
    balance: number;
    currency: string;
}>;
//# sourceMappingURL=paymentService.d.ts.map