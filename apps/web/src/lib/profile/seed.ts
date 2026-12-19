import type { Profile } from "@planici/schemas";

// SPEC-0011 §11 "Profile store": a sign-in already carries the Profile (the
// session user), so it hands it to the provider that mounts next and the pages
// read nothing a second time. It is consumed once and expires, so a profile
// never outlives the visit that signed in.
const LIFETIME_MS = 30_000;

let seed: { profile: Profile; expiresAt: number } | null = null;

export function seedProfile(profile: Profile): void {
	seed = { profile, expiresAt: Date.now() + LIFETIME_MS };
}

export function takeSeededProfile(): Profile | null {
	const held = seed;
	seed = null;
	return held && held.expiresAt > Date.now() ? held.profile : null;
}

export function clearSeededProfile(): void {
	seed = null;
}
