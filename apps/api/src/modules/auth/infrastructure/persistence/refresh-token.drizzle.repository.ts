import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DRIZZLE } from '@src/database/database.constants.js';
import type { Database } from '@src/database/database.module.js';
import type {
  RefreshTokenContext,
  RefreshTokenRepository,
  RevokeReason,
  StoredRefreshToken,
} from '../../ports/repositories/refresh-token.repository.js';
import { refreshTokens, users } from '@src/database/schema/index.js';
import { guardQuery } from './guard-query.js';

@Injectable()
export class DrizzleRefreshTokenRepository implements RefreshTokenRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async store(
    userId: string,
    tokenHash: string,
    familyId: string,
    expiresAt: Date,
    context: RefreshTokenContext,
    expectedPasswordHash?: string | null,
  ): Promise<boolean> {
    const row = {
      userId,
      tokenHash,
      familyId,
      expiresAt,
      ip: context.ip,
      userAgent: context.userAgent,
    };

    return guardQuery(async () => {
      if (expectedPasswordHash === undefined) {
        await this.db.insert(refreshTokens).values(row);
        return true;
      }

      return this.db.transaction(async (tx) => {
        // shared, so sign-ins run side by side; a password change (FOR UPDATE)
        // waits for it, and it waits for a change already under way
        const [user] = await tx
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.id, userId),
              sql`${users.passwordHash} is not distinct from ${expectedPasswordHash}`,
            ),
          )
          .for('share');
        if (!user) return false;

        await tx.insert(refreshTokens).values(row);
        return true;
      });
    });
  }

  async findByTokenHash(tokenHash: string): Promise<StoredRefreshToken | null> {
    return guardQuery(async () => {
      const [row] = await this.db
        .select({
          id: refreshTokens.id,
          userId: refreshTokens.userId,
          familyId: refreshTokens.familyId,
          expiresAt: refreshTokens.expiresAt,
          revokedAt: refreshTokens.revokedAt,
        })
        .from(refreshTokens)
        .where(eq(refreshTokens.tokenHash, tokenHash))
        .limit(1);

      return row ?? null;
    });
  }

  async revoke(id: string, reason: RevokeReason): Promise<boolean> {
    return guardQuery(async () => {
      const rows = await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date(), revokedReason: reason })
        .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
        .returning({
          id: refreshTokens.id,
        });

      return rows.length === 1;
    });
  }

  async revokeFamily(familyId: string, reason: RevokeReason): Promise<void> {
    return guardQuery(async () => {
      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date(), revokedReason: reason })
        .where(
          and(
            eq(refreshTokens.familyId, familyId),
            isNull(refreshTokens.revokedAt),
          ),
        );
    });
  }

  async revokeAllForUser(userId: string, reason: RevokeReason): Promise<void> {
    return guardQuery(async () => {
      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date(), revokedReason: reason })
        .where(
          and(
            eq(refreshTokens.userId, userId),
            isNull(refreshTokens.revokedAt),
          ),
        );
    });
  }
}
