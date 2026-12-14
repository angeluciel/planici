"use client";

import {
	LogOutIcon,
	MonitorIcon,
	MoonIcon,
	SunIcon,
	UserIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useToast } from "@/components/ui/feedback/toast";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuLinkItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { logout } from "@/lib/api/login";
import { getMe } from "@/lib/api/me";
import { isSignedOut } from "@/lib/api/signed-out";
import { useErrorMessage } from "./org-switcher";

type EmailState =
	| { kind: "idle" }
	| { kind: "loading" }
	| { kind: "ready"; email: string }
	| { kind: "failed" };

const THEMES = [
	{ value: "system", Icon: MonitorIcon },
	{ value: "dark", Icon: MoonIcon },
	{ value: "light", Icon: SunIcon },
] as const;

// The account button at the header's end (SPEC-0008 §4.3): the user's e-mail,
// the profile, the theme and signing out.
export function AccountMenu() {
	const t = useTranslations();
	const router = useRouter();
	const pathname = usePathname();
	const toast = useToast();
	const message = useErrorMessage();
	const { theme, setTheme } = useTheme();
	const [email, setEmail] = useState<EmailState>({ kind: "idle" });
	const [signingOut, setSigningOut] = useState(false);

	// The e-mail is requested on the first open and kept; a failure is
	// requested again on the next open (P-2).
	async function loadEmail() {
		setEmail({ kind: "loading" });
		const result = await getMe();
		if (result.ok) setEmail({ kind: "ready", email: result.user.email });
		else if (isSignedOut(result.error))
			router.replace({ pathname: "/login", query: { next: pathname } });
		else setEmail({ kind: "failed" });
	}

	async function signOut() {
		if (signingOut) return;
		setSigningOut(true);
		try {
			await logout();
		} catch {
			toast.show(message("network.unavailable"), "danger");
			setSigningOut(false);
			return;
		}
		router.replace("/login");
		router.refresh();
	}

	let emailLabel: string | null = null;
	if (email.kind === "ready") emailLabel = email.email;
	else if (email.kind === "loading" || email.kind === "idle")
		emailLabel = t("common.loading");

	return (
		<DropdownMenu
			onOpenChange={(open) => {
				if (open && (email.kind === "idle" || email.kind === "failed"))
					void loadEmail();
			}}
		>
			<DropdownMenuTrigger
				variant="ghost"
				iconOnly
				icon={<UserIcon aria-hidden="true" className="size-5" />}
				label={t("shell.account.open")}
				className="bg-background-brand-subtlest px-0 text-icon-brand hover:bg-background-brand-subtlest-hovered active:bg-background-brand-subtlest-pressed data-popup-open:bg-background-brand-subtlest-pressed"
			/>
			<DropdownMenuContent
				align="end"
				className="w-[min(16rem,calc(100vw-2rem))]"
			>
				<DropdownMenuGroup>
					{emailLabel !== null && (
						<>
							<DropdownMenuLabel className="truncate font-body-sm font-semibold text-text-primary">
								{emailLabel}
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
						</>
					)}
					<DropdownMenuLinkItem render={<Link href="/@me" />}>
						<UserIcon aria-hidden="true" className="size-4 text-icon" />
						{t("shell.account.profile")}
					</DropdownMenuLinkItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuLabel>{t("shell.account.theme")}</DropdownMenuLabel>
					<DropdownMenuRadioGroup
						value={theme ?? "system"}
						onValueChange={(value: string) => setTheme(value)}
					>
						{THEMES.map(({ value, Icon }) => (
							<DropdownMenuRadioItem key={value} value={value}>
								<Icon aria-hidden="true" className="size-4 text-icon" />
								{t(`shell.account.themes.${value}`)}
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					closeOnClick={false}
					disabled={signingOut}
					onClick={signOut}
				>
					<LogOutIcon aria-hidden="true" className="size-4 text-icon" />
					{signingOut ? t("dashboard.signing-out") : t("dashboard.sign-out")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
