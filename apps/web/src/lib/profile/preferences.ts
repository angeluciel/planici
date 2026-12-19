"use client";

import type {
	Preferences,
	PreferredLanguage,
	Theme,
	TimeFormat,
} from "@planici/schemas";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useToast } from "@/components/ui/feedback/toast";
import { usePathname, useRouter } from "@/i18n/navigation";
import { updatePreferences } from "@/lib/api/profile";
import { isSignedOut } from "@/lib/api/signed-out";
import { useFieldError } from "@/lib/form";
import { useProfile } from "./provider";

export type PreferenceKey = keyof Preferences;

// The choices of the account (SPEC-0011 R15, §4.5): each is stored in the account
// and, once stored, shown by every reader of the Profile. A choice that fails
// leaves the previous one in place and shows a toast (AC-0011-101).
export function usePreferenceActions() {
	const profile = useProfile();
	const router = useRouter();
	const pathname = usePathname();
	const locale = useLocale();
	const t = useTranslations("profile");
	const toast = useToast();
	const fieldError = useFieldError();
	const { theme: shownTheme, setTheme } = useTheme();
	// the choice being stored, shown as made until the server answers
	const [pending, setPending] = useState<Partial<Preferences>>({});

	function fail(error: string) {
		if (isSignedOut(error)) {
			router.replace({ pathname: "/login", query: { next: pathname } });
			return;
		}
		toast.show(
			fieldError(error) ?? fieldError("unexpected") ?? "unexpected",
			"danger",
		);
	}

	async function store(
		input: Partial<Preferences>,
		onStored?: (language: PreferredLanguage | null) => void,
	): Promise<boolean> {
		setPending((current) => ({ ...current, ...input }));
		const result = await updatePreferences(input as never);
		setPending((current) => {
			const next = { ...current };
			for (const key of Object.keys(input) as PreferenceKey[]) delete next[key];
			return next;
		});
		if (!result.ok) {
			fail(result.error);
			return false;
		}
		profile?.setProfile(result.profile);
		onStored?.(result.profile.preferences.language);
		return true;
	}

	const saved = profile?.profile?.preferences;
	return {
		/** The theme the person chose, or what is stored when nothing is in flight. */
		theme: (pending.theme ?? saved?.theme ?? shownTheme ?? "system") as Theme,
		timeFormat: (pending.timeFormat ??
			saved?.timeFormat ??
			"auto") as TimeFormat,
		/** The language chosen; unset, the page's. */
		language: (pending.language ??
			saved?.language ??
			locale) as PreferredLanguage,

		async chooseTheme(next: Theme) {
			const previous = (saved?.theme ?? shownTheme ?? "system") as Theme;
			if (next === (pending.theme ?? previous)) return;
			setTheme(next);
			if (!profile) return;
			const stored = await store({ theme: next });
			if (!stored) setTheme(previous);
		},

		async chooseTimeFormat(next: TimeFormat) {
			if (next === (pending.timeFormat ?? saved?.timeFormat)) return;
			const stored = await store({ timeFormat: next });
			if (stored) toast.show(t("timeFormat.savedToast"));
		},

		// true once stored
		async chooseLanguage(next: PreferredLanguage): Promise<boolean> {
			if (next === (pending.language ?? saved?.language ?? locale)) return true;
			return store({ language: next }, (language) => {
				if (language && language !== locale)
					router.replace(pathname, { locale: language });
			});
		},
	};
}
