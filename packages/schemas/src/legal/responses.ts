import { z } from "zod";

// GET /legal/versions (SPEC-0013 §7)
export const LegalVersionsResponseSchema = z.object({
	termsVersion: z.string(),
	privacyVersion: z.string(),
});

export type LegalVersionsResponse = z.output<typeof LegalVersionsResponseSchema>;
