import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { DRIZZLE } from '@src/database/database.constants.js';
import type { Database } from '@src/database/database.module.js';
import { emailChangeRequests } from '@src/database/schema/email-change-requests.js';
import type {
  EmailChangeRepository,
  EmailChangeRequest,
} from '../../ports/repositories/email-change.repository.js';
import { guardQuery } from './guard-query.js';

@Injectable()
export class DrizzleEmailChangeRepository implements EmailChangeRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async issue(
    userId: string,
    newEmail: string,
    codeHash: string,
    expiresAt: Date,
    requestIp: string | null,
  ): Promise<void> {
    return guardQuery(async () => {
      await this.db.transaction(async (tx) => {
        await tx
          .update(emailChangeRequests)
          .set({ consumedAt: new Date() })
          .where(
            and(
              eq(emailChangeRequests.userId, userId),
              isNull(emailChangeRequests.consumedAt),
            ),
          );

        await tx
          .insert(emailChangeRequests)
          .values({ userId, newEmail, codeHash, expiresAt, requestIp });
      });
    });
  }

  async findLatestForAddress(
    newEmail: string,
  ): Promise<EmailChangeRequest | null> {
    return guardQuery(async () => {
      const [row] = await this.db
        .select()
        .from(emailChangeRequests)
        .where(eq(emailChangeRequests.newEmail, newEmail))
        .orderBy(desc(emailChangeRequests.createdAt))
        .limit(1);

      return row ?? null;
    });
  }

  async findLatestOf(
    userId: string,
    newEmail: string,
  ): Promise<EmailChangeRequest | null> {
    return guardQuery(async () => {
      const [row] = await this.db
        .select()
        .from(emailChangeRequests)
        .where(
          and(
            eq(emailChangeRequests.userId, userId),
            eq(emailChangeRequests.newEmail, newEmail),
          ),
        )
        .orderBy(desc(emailChangeRequests.createdAt))
        .limit(1);

      return row ?? null;
    });
  }

  async hasUsedCode(
    userId: string,
    newEmail: string,
    codeHash: string,
  ): Promise<boolean> {
    return guardQuery(async () => {
      const [row] = await this.db
        .select({ id: emailChangeRequests.id })
        .from(emailChangeRequests)
        .where(
          and(
            eq(emailChangeRequests.userId, userId),
            eq(emailChangeRequests.newEmail, newEmail),
            eq(emailChangeRequests.codeHash, codeHash),
            isNotNull(emailChangeRequests.consumedAt),
          ),
        )
        .limit(1);

      return Boolean(row);
    });
  }

  async incrementAttempts(id: string): Promise<number> {
    return guardQuery(async () => {
      const [row] = await this.db
        .update(emailChangeRequests)
        .set({ attempts: sql`${emailChangeRequests.attempts} + 1` })
        .where(eq(emailChangeRequests.id, id))
        .returning({ attempts: emailChangeRequests.attempts });

      return row?.attempts ?? 0;
    });
  }
}
