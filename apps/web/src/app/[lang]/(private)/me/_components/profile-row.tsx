import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/feedback/skeleton";

type ProfileRowProps = {
	id: string;
	label: string;
	// null while the profile loads: a placeholder takes its place
	value: ReactNode | null;
	// opens the row's dialog; without it the row only shows
	onOpen?: () => void;
	// beneath the value
	note?: ReactNode;
};

// One datum of the profile (Figma: profile-card): label, value and, when it opens a
// dialog, an arrow. The whole row presses: the button covers it and is named by
// the label and the value. The label comes first in the row.
export function ProfileRow({
	id,
	label,
	value,
	onOpen,
	note,
}: Readonly<ProfileRowProps>) {
	const labelId = `${id}-label`;
	const interactive = onOpen !== undefined && value !== null;

	return (
		<li
			className={`relative grid grid-cols-[1fr_auto] items-center gap-x-4 rounded-md p-3 ${
				interactive ? "hover:bg-surface-hovered active:bg-surface-pressed" : ""
			}`}
		>
			<span id={labelId} className="font-body-lg font-bold text-text-bold">
				{label}
			</span>
			{value === null ? (
				<Skeleton
					data-testid="profile-placeholder"
					className="mt-1 h-5 w-40 max-w-full"
				/>
			) : (
				<span className="col-start-1 row-start-2 min-w-0 break-words font-body-md text-text-secondary">
					{value}
				</span>
			)}
			{note && (
				<span className="col-start-1 row-start-3 mt-1 font-body-sm text-text-secondary">
					{note}
				</span>
			)}
			{interactive && (
				<>
					<ChevronRightIcon
						aria-hidden="true"
						className="col-start-2 row-span-2 row-start-1 size-6 text-icon"
					/>
					<button
						type="button"
						onClick={onOpen}
						aria-label={
							typeof value === "string" ? `${label}: ${value}` : label
						}
						className="absolute inset-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-border-focused"
					/>
				</>
			)}
		</li>
	);
}
