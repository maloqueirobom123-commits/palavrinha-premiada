export declare const env: {
    nodeEnv: string;
    port: number;
    frontendUrl: string;
    adminUrl: string;
    db: {
        connectionString: string | undefined;
        host: string;
        port: number;
        name: string;
        user: string;
        password: string;
        ssl: boolean;
    };
    jwt: {
        secret: string;
        expiresIn: string;
        adminSecret: string;
        adminExpiresIn: string;
    };
    bcryptRounds: number;
    rateLimit: {
        windowMs: number;
        max: number;
        loginMax: number;
        loginWindowMs: number;
    };
    payment: {
        provider: string;
        apiKey: string;
        apiSecret: string;
        webhookSecret: string;
        apiUrl: string;
        pixup: {
            clientId: string;
            clientSecret: string;
            baseUrl: string;
            webhookIp: string;
        };
    };
    smtp: {
        host: string;
        port: number;
        user: string;
        pass: string;
        from: string;
    };
    corsOrigins: string[];
    sessionSecret: string;
    logLevel: string;
};
//# sourceMappingURL=env.d.ts.map