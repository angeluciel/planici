import type { ReactNode } from "react";

// What a list shows in place of its rows when it is empty or failed to load:
// an illustration (decorative), what happened, what to do, and the action.
export function StateMessage({
	title,
	hint,
	illustration,
	action,
	alert = false,
}: Readonly<{
	title: string;
	hint?: string;
	illustration?: ReactNode;
	action?: ReactNode;
	// announced as soon as it shows: use it for errors
	alert?: boolean;
}>) {
	return (
		<section className="flex w-full flex-col items-center gap-5 px-6 py-12 text-center">
			{illustration}
			<div
				role={alert ? "alert" : undefined}
				className="flex max-w-105 flex-col gap-2"
			>
				<h2 className="font-heading-sm text-text-bold">{title}</h2>
				{hint && (
					<p className="text-balance font-body-md text-text-secondary">
						{hint}
					</p>
				)}
			</div>
			{action}
		</section>
	);
}
