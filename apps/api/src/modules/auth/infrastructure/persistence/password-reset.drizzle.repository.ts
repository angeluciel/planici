import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { DRIZZLE } from '@src/database/database.constants.js';
import type { Database } from '@src/database/database.module.js';
import {
  loginAttempts,
  passwordResetTokens,
  refreshTokens,
  users,
} from '@src/database/schema/index.js';
import type {
  PasswordResetRedemption,
  PasswordResetRepository,
  PasswordResetToken,
} from '../../ports/repositories/password-reset.repository.js';
import { guardQuery } from './guard-query.js';

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

@Injectable()
export class DrizzlePasswordResetRepository implements PasswordResetRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async issue(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    requestIp: string | null,
    windowSeconds: number,
  ): Promise<boolean> {
    return guardQuery(async () => {
      return this.db.transaction(async (tx) => {
        // simultaneous requests for one account queue up here
        await this.lockUser(tx, userId);

        const [recent] = await tx
          .select({ id: passwordResetTokens.id })
          .from(passwordResetTokens)
          .where(
            and(
              eq(passwordResetTokens.userId, userId),
              gt(
                passwordResetTokens.createdAt,
                sql`now() - make_interval(secs => ${windowSeconds})`,
              ),
            ),
          )
          .limit(1);
        if (recent) return false;

        // Requesting a new link invalidates the old one
        await tx
          .update(passwordResetTokens)
          .set({ consumedAt: new Date() })
          .where(
            and(
              eq(passwordResetTokens.userId, userId),
              isNull(passwordResetTokens.consumedAt),
            ),
          );

        await tx
          .insert(passwordResetTokens)
          .values({ userId, tokenHash, expiresAt, requestIp });

        return true;
      });
    });
  }

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    return guardQuery(async () => {
      const [row] = await this.db
        .select({
          id: passwordResetTokens.id,
          userId: passwordResetTokens.userId,
          expiresAt: passwordResetTokens.expiresAt,
          consumedAt: passwordResetTokens.consumedAt,
        })
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.tokenHash, tokenHash))
        .limit(1);

      return row ?? null;
    });
  }

  async redeem({
    tokenId,
    userId,
    email,
    passwordHash,
  }: PasswordResetRedemption): Promise<boolean> {
    return guardQuery(async () => {
      return this.db.transaction(async (tx) => {
        // the user first, as in issue(), so the two cannot deadlock
        await this.lockUser(tx, userId);

        const now = new Date();
        const used = await tx
          .update(passwordResetTokens)
          .set({ consumedAt: now })
          .where(
            and(
              eq(passwordResetTokens.id, tokenId),
              isNull(passwordResetTokens.consumedAt),
            ),
          )
          .returning({ id: passwordResetTokens.id });
        if (used.length === 0) return false;

        await tx
          .update(users)
          .set({ passwordHash, passwordChangedAt: now, updatedAt: now })
          .where(eq(users.id, userId));

        await tx
          .update(refreshTokens)
          .set({ revokedAt: now, revokedReason: 'password-changed' })
          .where(
            and(
              eq(refreshTokens.userId, userId),
              isNull(refreshTokens.revokedAt),
            ),
          );

        await tx.delete(loginAttempts).where(eq(loginAttempts.email, email));

        return true;
      });
    });
  }

  private async lockUser(tx: Transaction, userId: string): Promise<void> {
    await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for('update');
  }
}
