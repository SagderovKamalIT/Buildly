import { randomUUID } from "node:crypto";
import type pg from "pg";

import { codeDigest, matchesCode, newSession, sessionDigest } from "./credentials.ts";

type User = { id: string; email: string };
type Challenge = { email: string; code_hash: Buffer };

export class AuthStore {
  private readonly pool: pg.Pool;
  private readonly secret: string;

  constructor(pool: pg.Pool, secret: string) {
    this.pool = pool;
    this.secret = secret;
  }

  private async transaction<T>(operation: (client: pg.PoolClient) => Promise<T>) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await operation(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async issue(email: string, code: string) {
    return this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(194823602)");
      const { rows: [limits] } = await client.query<{ recent: boolean; email_count: number; total: number }>(`
        SELECT count(*) FILTER (WHERE email = $1 AND created_at > now() - interval '1 minute') > 0 AS recent,
          (count(*) FILTER (WHERE email = $1 AND created_at > now() - interval '15 minutes'))::int AS email_count,
          count(*)::int AS total
        FROM auth_email_codes WHERE created_at > now() - interval '1 hour'
      `, [email]);
      if (limits.recent || limits.email_count >= 3 || limits.total >= 30) return null;

      const id = randomUUID();
      await client.query("UPDATE auth_email_codes SET used_at = now() WHERE email = $1 AND used_at IS NULL", [email]);
      await client.query(`
        INSERT INTO auth_email_codes (id, email, code_hash, expires_at)
        VALUES ($1, $2, $3, now() + interval '10 minutes')
      `, [id, email, codeDigest(this.secret, id, code)]);
      await client.query("DELETE FROM auth_email_codes WHERE created_at < now() - interval '1 day'");
      await client.query("DELETE FROM auth_sessions WHERE expires_at <= now()");
      return id;
    });
  }

  async invalidate(id: string) {
    await this.pool.query("UPDATE auth_email_codes SET used_at = now() WHERE id = $1 AND used_at IS NULL", [id]);
  }

  async verify(id: string, code: string) {
    return this.transaction(async client => {
      const { rows: [challenge] } = await client.query<Challenge>(`
        SELECT email, code_hash FROM auth_email_codes
        WHERE id = $1 AND used_at IS NULL AND expires_at > now() AND failed_attempts < 5
        FOR UPDATE
      `, [id]);
      if (!challenge) return null;
      if (!matchesCode(challenge.code_hash, codeDigest(this.secret, id, code))) {
        await client.query("UPDATE auth_email_codes SET failed_attempts = failed_attempts + 1 WHERE id = $1", [id]);
        return null;
      }

      await client.query("UPDATE auth_email_codes SET used_at = now() WHERE id = $1", [id]);
      const newUserId = randomUUID();
      const { rows: [user] } = await client.query<User>(`
        INSERT INTO auth_users (id, email) VALUES ($1, $2)
        ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
        RETURNING id, email
      `, [newUserId, challenge.email]);
      const token = newSession();
      await client.query(`
        INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '7 days')
      `, [sessionDigest(token), user.id]);
      return { user, token, newAccount: user.id === newUserId };
    });
  }

  async hasYandex(userId: string) {
    const { rowCount } = await this.pool.query("SELECT 1 FROM auth_yandex_identities WHERE user_id = $1", [userId]);
    return rowCount === 1;
  }

  async linkYandex(subject: string, session: string) {
    return this.transaction(async client => {
      await client.query(`
        INSERT INTO auth_yandex_identities (subject, user_id)
        SELECT $1, user_id FROM auth_sessions WHERE token_hash = $2 AND expires_at > now()
        ON CONFLICT DO NOTHING
      `, [subject, sessionDigest(session)]);
      const { rowCount } = await client.query(`
        SELECT 1 FROM auth_yandex_identities AS y JOIN auth_sessions AS s ON y.user_id = s.user_id
        WHERE y.subject = $1 AND s.token_hash = $2 AND s.expires_at > now()
      `, [subject, sessionDigest(session)]);
      return rowCount === 1;
    });
  }

  async signInWithYandex(subject: string) {
    const token = newSession();
    const { rowCount } = await this.pool.query(`
      INSERT INTO auth_sessions (token_hash, user_id, expires_at)
      SELECT $2, user_id, now() + interval '7 days' FROM auth_yandex_identities WHERE subject = $1
    `, [subject, sessionDigest(token)]);
    return rowCount === 1 ? token : null;
  }

  async userFor(token: string) {
    const { rows: [user] } = await this.pool.query<User>(`
      SELECT u.id, u.email FROM auth_sessions AS s JOIN auth_users AS u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()
    `, [sessionDigest(token)]);
    return user ?? null;
  }

  async revoke(token: string) {
    await this.pool.query("DELETE FROM auth_sessions WHERE token_hash = $1", [sessionDigest(token)]);
  }
}
