export const PASSWORD_RESET_REPOSITORY = Symbol('PASSWORD_RESET_REPOSITORY');

export type PasswordResetToken = {
  id: string;
  userId: string;
  expiresAt: Date;
  consumedAt: Date | null;
};

export type PasswordResetRedemption = {
  tokenId: string;
  userId: string;
  email: string;
  passwordHash: string;
};

export interface PasswordResetRepository {
  /**
   * Issuing a new token invalidates the user's outstanding ones. Answers
   * `false`, changing nothing, when the user already got a token in the last
   * `windowSeconds` (SPEC-0012 R10).
   */
  issue(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    requestIp: string | null,
    windowSeconds: number,
  ): Promise<boolean>;
  findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null>;
  /**
   * Uses the token up, sets the password, ends every session and clears the
   * failed sign-ins, as one step. Answers `false`, changing nothing, when the
   * token was already used (SPEC-0012 R5).
   */
  redeem(redemption: PasswordResetRedemption): Promise<boolean>;
}
