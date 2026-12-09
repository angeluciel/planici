"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

const noSubscription = () => () => undefined;

export default function Header({
	hideWithoutHistory = false,
}: Readonly<{ hideWithoutHistory?: boolean }>) {
	const router = useRouter();
	const t = useTranslations("common");
	// A tab opened from the registration has no earlier page to go back to (SPEC-0013 R10, AC-0013-20).
	// Hidden on the server and while hydrating, since only the browser knows its history.
	const hasHistory = useSyncExternalStore(
		noSubscription,
		() => window.history.length > 1,
		() => false,
	);

	return (
		<div className="min-w-full py-3 flex justify-start items-center">
			{(!hideWithoutHistory || hasHistory) && (
				<button
					type="button"
					onClick={() => router.back()}
					aria-label={t("back")}
					className="p-3 rounded-md bg-surface-raised hover:bg-surface-raised-hovered shadow-raised transition-all duration-100 active:bg-surface-raised-pressed lg:hidden"
				>
					<ArrowLeft aria-hidden />
				</button>
			)}
		</div>
	);
}
