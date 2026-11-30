import "client-only";
import {
	type LegalVersions,
	LegalVersionsResponseSchema,
} from "@planici/schemas";
import axios from "axios";

const legalClient = axios.create({ baseURL: "/api/legal", timeout: 15_000 });

/**
 * The versions a registration must accept now, read when the API refused the
 * ones this tab was built with (SPEC-0013 R6, §7). `null` when they cannot be read.
 */
export async function fetchLegalVersions(): Promise<LegalVersions | null> {
	try {
		const response = await legalClient.get<unknown>("/versions");
		const result = LegalVersionsResponseSchema.safeParse(response.data);
		return result.success
			? { terms: result.data.termsVersion, privacy: result.data.privacyVersion }
			: null;
	} catch {
		return null;
	}
}
