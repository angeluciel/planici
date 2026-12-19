"use client";

import type { Tenant } from "@planici/schemas";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useWideNav } from "@/hooks/use-media-query";
import { getActiveTenant } from "@/lib/api/tenants";
import { useRequiredProfile } from "@/lib/profile";
import Header from "../orgs/_components/header";
import { ActiveTenantContext } from "../orgs/[tenant]/tenant-gate";
import { BackToAppContext } from "./_components/layout-context";
import { ProfileNav } from "./_components/profile-nav";

// The frame of every profile page (SPEC-0011 §4.1 step 4). Wide: the app header
// (without the organization switcher when the user has opened none) and the side
// bar beside the page. Phones: the page alone. It reads the last organization
// opened once, for the header (shown with the page, once the profile is known)
// and for "Voltar ao app".
export default function ProfileLayout({
	children,
}: Readonly<{ children: ReactNode }>) {
	const wide = useWideNav();
	const { state } = useRequiredProfile();
	const [tenant, setTenant] = useState<Tenant | null>(null);
	const navButton = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		let cancelled = false;
		getActiveTenant()
			.then((result) => {
				if (!cancelled && result.ok) setTenant(result.tenant);
			})
			.catch(() => undefined);
		return () => {
			cancelled = true;
		};
	}, []);

	return (
		<ActiveTenantContext value={state.status === "ready" ? tenant : null}>
			<BackToAppContext value={tenant ? `/orgs/${tenant.id}` : "/orgs"}>
				<div className="flex min-h-dvh flex-col">
					{wide && (
						<Header
							navOpen={false}
							onOpenNav={() => undefined}
							navButtonRef={navButton}
						/>
					)}
					<div className="flex flex-1">
						{wide && <ProfileNav />}
						<main className="min-w-0 flex-1 px-4 py-6 md:px-16 md:py-12">
							<div className="w-full max-w-160">{children}</div>
						</main>
					</div>
				</div>
			</BackToAppContext>
		</ActiveTenantContext>
	);
}
