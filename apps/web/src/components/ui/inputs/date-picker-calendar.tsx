"use client";

import { Popover } from "@base-ui/react/popover";
import {
	endOfWeek,
	getLocalTimeZone,
	parseDate,
	startOfWeek,
	today,
} from "@internationalized/date";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
	AnimatePresence,
	type HTMLMotionProps,
	motion,
	useIsPresent,
	useReducedMotion,
} from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { type KeyboardEvent, type RefObject, useRef, useState } from "react";
import {
	Button,
	Calendar,
	CalendarCell,
	CalendarGrid,
	CalendarGridBody,
	CalendarGridHeader,
	CalendarHeaderCell,
	Heading,
} from "react-aria-components";
import { durations } from "@/utils/motion";

type CalendarProps = {
	label: string;
	// the field, which the calendar opens under, or over when only that fits
	anchor: RefObject<HTMLElement | null>;
	// opens and closes the calendar, so a press on it is not a press outside
	button: RefObject<HTMLElement | null>;
	returnTo: RefObject<HTMLElement | null>;
	// the valid date in the field, read as the calendar opens
	date: () => string | null;
	onChoose: (date: string) => void;
	// with the element that takes focus, when it is not the one that opened it
	onClose: (focus?: HTMLElement | null) => void;
};

const MONTH_BUTTON =
	"flex size-10 cursor-pointer items-center justify-center rounded-md text-icon-base outline-none data-hovered:bg-surface-overlay-hovered data-focus-visible:outline-2 data-focus-visible:outline-border-focused";

// The chosen day is filled and today is outlined: never by color alone (§4 step 5).
const DAY =
	"flex size-10 cursor-pointer items-center justify-center rounded-md font-body-sm tabular-nums text-text-primary outline-none data-hovered:bg-surface-overlay-hovered data-outside-month:cursor-default data-outside-month:text-text-disabled data-today:border-2 data-today:border-border-brand data-today:font-medium data-selected:bg-background-brand-bold data-selected:text-text-inverse data-focus-visible:outline-2 data-focus-visible:outline-offset-1 data-focus-visible:outline-border-focused";

export function DatePickerCalendar({
	open,
	...frame
}: Readonly<CalendarProps & { open: boolean }>) {
	return (
		<AnimatePresence>
			{open && <Frame key="calendar" {...frame} />}
		</AnimatePresence>
	);
}

function Frame({
	label,
	anchor,
	button,
	returnTo,
	date,
	onChoose,
	onClose,
}: Readonly<CalendarProps>) {
	const t = useTranslations("common.date-picker");
	const locale = useLocale();
	const open = useIsPresent();
	const reducedMotion = useReducedMotion();
	const popup = useRef<HTMLDivElement>(null);
	const [value] = useState(() => {
		const current = date();
		return current ? parseDate(current) : null;
	});
	const [focused, setFocused] = useState(
		() => value ?? today(getLocalTimeZone()),
	);

	const hidden = { opacity: 0, scale: reducedMotion ? 1 : 0.96 };
	const transition = {
		duration: reducedMotion ? durations.instant : durations.normal,
		ease: "easeOut",
	} as const;

	// The library goes to the ends of the month; here they are the week's (§4 step 7).
	function onKeyDownCapture(event: KeyboardEvent<HTMLDivElement>) {
		if (event.key !== "Home" && event.key !== "End") return;
		if (!(event.target as HTMLElement).closest('[role="grid"]')) return;
		event.preventDefault();
		event.stopPropagation();
		const end = event.key === "Home" ? startOfWeek : endOfWeek;
		setFocused(end(focused, locale, "sun"));
	}

	return (
		<Popover.Root
			open={open}
			onOpenChange={(next, details) => {
				if (next) return;
				const target = details.event.target;
				if (target instanceof Node && button.current?.contains(target)) return;
				onClose(details.reason === "escape-key" ? undefined : button.current);
			}}
		>
			<Popover.Portal keepMounted>
				<Popover.Positioner
					anchor={anchor}
					side="bottom"
					align="end"
					sideOffset={4}
					collisionPadding={8}
					className="z-50"
				>
					<Popover.Popup
						ref={popup}
						aria-label={t("open")}
						initialFocus={() =>
							popup.current?.querySelector<HTMLElement>(
								'[role="gridcell"] [tabindex="0"]',
							) ?? true
						}
						finalFocus={() => returnTo.current}
						inert={!open}
						onKeyDownCapture={onKeyDownCapture}
						className="max-h-(--available-height) origin-(--transform-origin) overflow-y-auto rounded-lg border border-border-bold bg-surface-overlay p-3 text-text-primary shadow-overlay focus:outline-none"
						render={(props) => (
							<motion.div
								{...(props as HTMLMotionProps<"div">)}
								// Base UI hides it once closed; Motion removes it after the exit
								hidden={false}
								initial={hidden}
								animate={{ opacity: 1, scale: 1 }}
								exit={hidden}
								transition={transition}
							/>
						)}
					>
						<Calendar
							aria-label={label}
							firstDayOfWeek="sun"
							value={value}
							focusedValue={focused}
							onFocusChange={setFocused}
							onChange={(next) => onChoose(next.toString())}
						>
							<div className="flex items-center justify-between">
								<Button
									slot="previous"
									aria-label={t("previous-month")}
									className={MONTH_BUTTON}
								>
									<ChevronLeftIcon aria-hidden="true" className="size-4" />
								</Button>
								<Heading className="font-body-sm font-medium text-text-bold first-letter:uppercase" />
								<Button
									slot="next"
									aria-label={t("next-month")}
									className={MONTH_BUTTON}
								>
									<ChevronRightIcon aria-hidden="true" className="size-4" />
								</Button>
							</div>
							<CalendarGrid className="border-collapse">
								<CalendarGridHeader>
									{(weekday) => (
										<CalendarHeaderCell className="size-10 p-0 font-body-xs font-medium text-text-secondary">
											{weekday}
										</CalendarHeaderCell>
									)}
								</CalendarGridHeader>
								<CalendarGridBody className="[&_td]:p-0">
									{(day) => <CalendarCell date={day} className={DAY} />}
								</CalendarGridBody>
							</CalendarGrid>
						</Calendar>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
