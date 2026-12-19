"use client";

import type { Profile } from "@planici/schemas";
import { useTheme } from "next-themes";
import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getProfile } from "@/lib/api/profile";
import { isSignedOut } from "@/lib/api/signed-out";
import { takeSeededProfile } from "./seed";

export type ProfileState =
	| { status: "loading" }
	| { status: "ready"; profile: Profile }
	| { status: "error"; error: string };

export type ProfileContextValue = {
	state: ProfileState;
	/** The Profile, or null while it loads or when loading failed. */
	profile: Profile | null;
	/** Reads the Profile again (the retry of a failed load). */
	reload: () => void;
	/** Takes in the Profile an update answered with: every reader shows it at once. */
	setProfile: (profile: Profile) => void;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

// The account's Profile, shared by the whole private area: the account menu,
// the Agenda and the profile pages (SPEC-0011 AC-0011-62, -86, -87, -96). It
// starts from the Profile a sign-in put in the seed, and otherwise reads
// GET /api/auth/me once.
export function ProfileProvider({
	children,
}: Readonly<{ children: ReactNode }>) {
	const router = useRouter();
	const pathname = usePathname();
	const { setTheme } = useTheme();
	const [state, setState] = useState<ProfileState>(() => {
		const seeded = takeSeededProfile();
		return seeded
			? { status: "ready", profile: seeded }
			: { status: "loading" };
	});
	const started = useRef(state.status === "ready");
	const pathRef = useRef(pathname);
	pathRef.current = pathname;

	const load = useCallback(async () => {
		setState({ status: "loading" });
		try {
			const result = await getProfile();
			if (result.ok) {
				setState({ status: "ready", profile: result.profile });
			} else if (isSignedOut(result.error)) {
				router.replace({
					pathname: "/login",
					query: { next: pathRef.current },
				});
			} else {
				setState({ status: "error", error: result.error });
			}
		} catch {
			setState({ status: "error", error: "unexpected" });
		}
	}, [router]);

	useEffect(() => {
		if (started.current) return;
		started.current = true;
		void load();
	}, [load]);

	const setProfile = useCallback((profile: Profile) => {
		setState({ status: "ready", profile });
	}, []);

	const profile = state.status === "ready" ? state.profile : null;

	// AC-0011-86: the account's theme applies once the profile is known, on any
	// page, in any browser
	const theme = profile?.preferences.theme;
	useEffect(() => {
		if (theme) setTheme(theme);
	}, [theme, setTheme]);

	const value = useMemo<ProfileContextValue>(
		() => ({ state, profile, reload: () => void load(), setProfile }),
		[state, profile, load, setProfile],
	);

	return <ProfileContext value={value}>{children}</ProfileContext>;
}

/** The shared Profile, or null outside a ProfileProvider (the shell's own tests). */
export function useProfile(): ProfileContextValue | null {
	return use(ProfileContext);
}

export function useRequiredProfile(): ProfileContextValue {
	const value = use(ProfileContext);
	if (!value) throw new Error("useRequiredProfile needs a ProfileProvider");
	return value;
}
