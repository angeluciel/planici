export const EMAIL_CHANGE_REPOSITORY = Symbol('EMAIL_CHANGE_REPOSITORY');

export type EmailChangeRequest = {
  id: string;
  userId: string;
  newEmail: string;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
};

export interface EmailChangeRepository {
  /** Consumes the account's earlier open requests and stores the new one (SPEC-0011 R12). */
  issue(
    userId: string,
    newEmail: string,
    codeHash: string,
    expiresAt: Date,
    requestIp: string | null,
  ): Promise<void>;

  /** The newest request for the address, from any account: the R8 wait is per address. */
  findLatestForAddress(newEmail: string): Promise<EmailChangeRequest | null>;

  /** The account's newest request for the address, consumed or not. */
  findLatestOf(
    userId: string,
    newEmail: string,
  ): Promise<EmailChangeRequest | null>;

  /** Whether a request the account replaced or used for the address carries this code hash. */
  hasUsedCode(
    userId: string,
    newEmail: string,
    codeHash: string,
  ): Promise<boolean>;

  incrementAttempts(id: string): Promise<number>;
}
