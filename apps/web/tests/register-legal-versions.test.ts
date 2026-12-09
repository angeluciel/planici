// SPEC-0013 AC-0013-14: saved registration progress whose acceptance was given
// for an earlier version of either document has its acceptance cleared, so the
// acceptance checkbox is unchecked when the person next reaches the step.
import { LEGAL_VERSIONS } from "@planici/schemas";
import { describe, expect, it } from "vitest";
import {
	restoreRegisterDraft,
	serializeRegisterDraft,
} from "@/app/[lang]/(auth)/register/_lib/register-draft";
import { EMPTY_REGISTER_DATA } from "@/types/register";

const EARLIER = "2025-01-01";
const ACCEPTED_AT = "2026-11-01T12:00:00.000Z";

function savedDraft(versions: {
	termsVersion: string;
	privacyVersion: string;
}) {
	return JSON.stringify({
		email: "ana@example.com",
		name: "Ana",
		surname: "Souza",
		slug: "ana-souza",
		provider: "email",
		acceptedTerms: true,
		marketingOptIn: true,
		acceptedTermsAt: ACCEPTED_AT,
		...versions,
	});
}

describe("restoring saved registration progress", () => {
	it.each([
		{
			document: "Terms",
			versions: {
				termsVersion: EARLIER,
				privacyVersion: LEGAL_VERSIONS.privacy,
			},
		},
		{
			document: "Privacy Policy",
			versions: { termsVersion: LEGAL_VERSIONS.terms, privacyVersion: EARLIER },
		},
	])("AC-0013-14 restoring progress accepted for an earlier $document version clears the acceptance", ({
		versions,
	}) => {
		const restored = restoreRegisterDraft(savedDraft(versions));

		expect(restored.acceptedTerms).toBe(false);
		expect(restored.acceptedTermsAt).toBeNull();
		expect(restored.termsVersion).toBe("");
		expect(restored.privacyVersion).toBe("");
		// what the person entered is kept
		expect(restored.email).toBe("ana@example.com");
		expect(restored.slug).toBe("ana-souza");
		expect(restored.marketingOptIn).toBe(true);
	});

	it("AC-0013-14 keeps the acceptance when both versions are still the current ones", () => {
		const restored = restoreRegisterDraft(
			savedDraft({
				termsVersion: LEGAL_VERSIONS.terms,
				privacyVersion: LEGAL_VERSIONS.privacy,
			}),
		);

		expect(restored.acceptedTerms).toBe(true);
		expect(restored.acceptedTermsAt).toBe(ACCEPTED_AT);
		expect(restored.termsVersion).toBe(LEGAL_VERSIONS.terms);
		expect(restored.privacyVersion).toBe(LEGAL_VERSIONS.privacy);
	});

	it("AC-0013-14 clears an acceptance saved before the Privacy Policy version was stored", () => {
		const { privacyVersion: _omitted, ...withoutPrivacy } = JSON.parse(
			savedDraft({
				termsVersion: LEGAL_VERSIONS.terms,
				privacyVersion: LEGAL_VERSIONS.privacy,
			}),
		);

		const restored = restoreRegisterDraft(JSON.stringify(withoutPrivacy));

		expect(restored.acceptedTerms).toBe(false);
		expect(restored.acceptedTermsAt).toBeNull();
	});

	it("AC-0013-14 saves the Privacy Policy version with the progress", () => {
		const saved = JSON.parse(
			serializeRegisterDraft({
				...EMPTY_REGISTER_DATA,
				acceptedTerms: true,
				acceptedTermsAt: ACCEPTED_AT,
				termsVersion: LEGAL_VERSIONS.terms,
				privacyVersion: LEGAL_VERSIONS.privacy,
			}),
		);

		expect(saved.privacyVersion).toBe(LEGAL_VERSIONS.privacy);
	});
});
