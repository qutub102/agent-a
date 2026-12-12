export interface EnvConfig {
    port: number;
    corsOrigin: string;
    openai: {
        apiKey: string;
        model: string;
        baseUrl: string | undefined;
    };
    db: {
        server: string;
        port: number | undefined;
        database: string;
        user: string;
        password: string;
        encrypt: boolean;
        trustServerCertificate: boolean;
        authType: string;
        domain: string;
    };
}
export declare const env: EnvConfig;
