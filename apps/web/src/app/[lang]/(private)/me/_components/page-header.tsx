import type { ReactNode } from "react";

// Title and the line that explains the page (Figma: profile-page-header).
export function PageHeader({
	id,
	title,
	subtitle,
	back,
}: Readonly<{
	id: string;
	title: string;
	subtitle: string;
	// the back link of a category page on phones
	back?: ReactNode;
}>) {
	return (
		<div className="flex flex-col gap-2 px-3">
			{back}
			<h1 id={id} className="font-heading-md text-text-bold">
				{title}
			</h1>
			<p className="font-body-md text-text-secondary">{subtitle}</p>
		</div>
	);
}
