import { InvalidTokenError } from '../domain/errors/auth.errors.js';
import type { User } from '../domain/user.entity.js';
import type { UserRepository } from '../ports/repositories/user.repository.js';

/**
 * The account behind a verified access token (SPEC-0011 R2): a missing one is a
 * 401, a suspended or deleted one a 403.
 */
export async function loadActiveUser(
  users: UserRepository,
  userId: string,
): Promise<User> {
  const user = await users.findById(userId);
  if (!user) throw new InvalidTokenError();

  user.assertCanAuthenticate();
  return user;
}
