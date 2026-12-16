import { Request, Response, NextFunction } from 'express';
export interface AuthUser {
    id: string;
    email: string;
    name: string;
}
export interface AuthAdmin {
    id: string;
    email: string;
    name: string;
    role: string;
}
declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
            admin?: AuthAdmin;
        }
    }
}
export declare function authenticateUser(req: Request, _res: Response, next: NextFunction): void;
export declare function authenticateAdmin(req: Request, _res: Response, next: NextFunction): void;
export declare function requirePermission(...permissions: string[]): (req: Request, _res: Response, next: NextFunction) => Promise<void>;
export declare function requireRole(...roles: string[]): (req: Request, _res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map