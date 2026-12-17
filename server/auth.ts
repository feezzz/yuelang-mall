import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const SECRET = process.env.JWT_SECRET || 'yuelang-mall-local-dev-secret-change-in-prod';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminTokenPayload {
  scope: 'admin';
  id: string;
  username: string;
  displayName: string;
  role: string;
  exp: number;
}

export interface CustomerTokenPayload {
  scope: 'customer';
  memberId: string;
  phone: string;
  nickname: string;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function signToken<T extends object>(payload: T): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const fullPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}

function verifyRawToken<T extends { exp?: number }>(token: string): T | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = base64UrlEncode(
      crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest(),
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(body)) as T;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function signAdminToken(payload: Omit<AdminTokenPayload, 'exp' | 'scope'>): string {
  return signToken({ ...payload, scope: 'admin' as const });
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  const decoded = verifyRawToken<AdminTokenPayload & { scope?: string }>(token);
  if (!decoded) return null;
  if (decoded.scope && decoded.scope !== 'admin') return null;
  return { ...decoded, scope: 'admin' };
}

export function signCustomerToken(payload: Omit<CustomerTokenPayload, 'exp' | 'scope'>): string {
  return signToken({ ...payload, scope: 'customer' as const });
}

export function verifyCustomerToken(token: string): CustomerTokenPayload | null {
  const decoded = verifyRawToken<CustomerTokenPayload>(token);
  if (!decoded || decoded.scope !== 'customer' || !decoded.memberId) return null;
  return decoded;
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminTokenPayload;
}

export interface CustomerRequest extends Request {
  customer?: CustomerTokenPayload;
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '请先登录商家管理后台' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: '登录态已过期，请重新登录' });
    return;
  }
  req.admin = payload;
  next();
}

function extractCustomerToken(req: Request): string | null {
  const custom = req.headers['x-customer-token'];
  if (typeof custom === 'string' && custom.trim()) return custom.trim();
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

export function optionalCustomer(req: CustomerRequest, _res: Response, next: NextFunction) {
  const token = extractCustomerToken(req);
  if (token) {
    const payload = verifyCustomerToken(token);
    if (payload) req.customer = payload;
  }
  next();
}

export function requireCustomer(req: CustomerRequest, res: Response, next: NextFunction) {
  const token = extractCustomerToken(req);
  const payload = token ? verifyCustomerToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: '请先登录会员账号后再操作' });
    return;
  }
  req.customer = payload;
  next();
}
