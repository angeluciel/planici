import { z } from "zod";

// The reduced account shape; the Profile (profile.ts) extends it.
export const AuthUserSchema = z.object({
	id: z.uuid(),
	email: z.email(),
	name: z.string(),
	surname: z.string(),
	slug: z.string(),
	displayName: z.string(),
	avatarUrl: z.string().nullable(),
	emailVerified: z.boolean(),
});
