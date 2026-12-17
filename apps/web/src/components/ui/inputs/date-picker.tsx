"use client";

import {
	CalendarDate,
	getLocalTimeZone,
	parseDate,
	today,
} from "@internationalized/date";
import { CalendarIcon } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import {
	type KeyboardEvent,
	type Ref,
	useContext,
	useEffect,
	useId,
	useImperativeHandle,
	useRef,
	useState,
} from "react";
import {
	DateField,
	DateFieldStateContext,
	DateInput,
	DateSegment,
	I18nProvider,
	Label,
} from "react-aria-components";
import { flushSync } from "react-dom";
import { type DateParts, dateOf, EMPTY_DATE, partsOf } from "@/lib/date-parts";
import { scales, springs } from "@/utils/motion";
import { DatePickerCalendar } from "./date-picker-calendar";
import { FieldBox, FieldSlot } from "./field-box";
import { FieldHint } from "./field-hint";
import { inputVariants } from "./input-variants";

type FieldState = NonNullable<React.ContextType<typeof DateFieldStateContext>>;

type DatePickerProps = {
	label: string;
	// starts the field; from then on the field holds its own parts
	defaultValue?: DateParts;
	// every change, also to a date that is incomplete or does not exist
	onChange: (parts: DateParts) => void;
	// shown under the field; marks it invalid
	error?: string;
	disabled?: boolean;
	ref?: Ref<{ focus(): void }>;
};

// A date typed by its parts or chosen in a calendar (SPEC-0023).
export function DatePicker({
	label,
	defaultValue = EMPTY_DATE,
	onChange,
	error,
	disabled = false,
	ref,
}: Readonly<DatePickerProps>) {
	const t = useTranslations("common.date-picker");
	const locale = useLocale();
	const hintId = useId();
	const box = useRef<HTMLDivElement>(null);
	const button = useRef<HTMLButtonElement>(null);
	const field = useRef<FieldState>(null);
	const parts = useRef(defaultValue);
	// what focus returns to when the calendar closes (§4 steps 6 and 8)
	const returnTo = useRef<HTMLElement>(null);
	const [initial] = useState(() => {
		const date = dateOf(defaultValue);
		return date ? parseDate(date) : null;
	});
	const [calendar, setCalendar] = useState({ open: false, times: 0 });
	const status = error ? "error" : "default";
	const s = inputVariants({ status, disabled });

	useImperativeHandle(ref, () => ({
		focus() {
			box.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
		},
	}));

	// Corrects a date that does not exist, as leaving the field does (R3), and
	// reports it before what comes next reads the date.
	function correct() {
		flushSync(() => field.current?.confirmPlaceholder());
	}

	function openCalendar(opener: HTMLElement | null) {
		correct();
		returnTo.current = opener;
		setCalendar(({ times }) => ({ open: true, times: times + 1 }));
	}

	function closeCalendar(focus?: HTMLElement | null) {
		if (focus) returnTo.current = focus;
		setCalendar((current) => ({ ...current, open: false }));
	}

	// Caught before the part sees them: it would also change its value on the arrow.
	function onPartKey(event: KeyboardEvent<HTMLDivElement>) {
		if (event.altKey && event.key === "ArrowDown") {
			event.preventDefault();
			event.stopPropagation();
			openCalendar(event.target as HTMLElement);
		} else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
			event.preventDefault();
			event.stopPropagation();
			correct();
			submitButtonOf(event.currentTarget)?.click();
		}
	}

	return (
		<I18nProvider locale={locale}>
			<DateField
				defaultValue={initial}
				granularity="day"
				shouldForceLeadingZeros
				placeholderValue={today(getLocalTimeZone())}
				isDisabled={disabled}
				isInvalid={Boolean(error)}
				validationBehavior="aria"
				aria-describedby={error ? hintId : undefined}
				className={s.root({ class: "min-w-0" })}
			>
				<FieldParts
					state={field}
					onChange={(next) => {
						parts.current = next;
						onChange(next);
					}}
				/>
				<Label className={s.label({ class: "w-auto" })}>{label}</Label>
				<FieldBox
					ref={box}
					className={s.textfield({ class: "pr-1" })}
					disabled={disabled}
				>
					<FieldSlot className="flex min-w-0 flex-1">
						<div
							role="presentation"
							className="min-w-0 flex-1"
							onKeyDownCapture={onPartKey}
						>
							<DateInput className={s.input()}>
								{(segment) => (
									<DateSegment
										segment={segment}
										className="rounded-sm px-px tabular-nums outline-none data-placeholder:text-text-secondary data-focused:bg-background-brand-bold data-focused:text-text-inverse data-disabled:text-text-disabled"
									>
										{({ type, text, isPlaceholder }) =>
											isPlaceholder &&
											(type === "day" || type === "month" || type === "year")
												? t(`placeholder.${type}`)
												: text
										}
									</DateSegment>
								)}
							</DateInput>
						</div>
					</FieldSlot>
					<FieldSlot className="flex shrink-0">
						<motion.button
							ref={button}
							whileTap={{ scale: scales.iconButton.tap }}
							transition={springs.snappy}
							type="button"
							aria-label={t("open")}
							aria-haspopup="dialog"
							aria-expanded={calendar.open}
							disabled={disabled}
							onClick={() =>
								calendar.open
									? closeCalendar(button.current)
									: openCalendar(button.current)
							}
							className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-icon-subtle hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused disabled:cursor-not-allowed disabled:text-icon-disabled disabled:hover:bg-transparent"
						>
							<CalendarIcon aria-hidden="true" className="size-4" />
						</motion.button>
					</FieldSlot>
				</FieldBox>
				<FieldHint
					id={hintId}
					status={status}
					disabled={disabled}
					text={error}
				/>
			</DateField>
			<DatePickerCalendar
				key={calendar.times}
				open={calendar.open}
				label={label}
				anchor={box}
				button={button}
				returnTo={returnTo}
				date={() => dateOf(parts.current)}
				onChoose={(date) => {
					const { day, month, year } = partsOf(date);
					if (day && month && year) {
						field.current?.setValue(new CalendarDate(year, month, day));
					}
					closeCalendar(button.current);
				}}
				onClose={closeCalendar}
			/>
		</I18nProvider>
	);
}

// Reports the parts shown. The library's own onChange says nothing of an incomplete
// date and takes the year 202, on the way to 2026, for a real one.
function FieldParts({
	state: held,
	onChange,
}: Readonly<{
	state: React.RefObject<FieldState | null>;
	onChange: (parts: DateParts) => void;
}>) {
	const state = useContext(DateFieldStateContext);
	const part = (type: keyof DateParts) => {
		const segment = state?.segments.find((item) => item.type === type);
		return segment && !segment.isPlaceholder ? (segment.value ?? null) : null;
	};
	const day = part("day");
	const month = part("month");
	const year = part("year");
	const last = useRef({ day, month, year });

	useEffect(() => {
		held.current = state;
	});
	useEffect(() => {
		const before = last.current;
		if (before.day === day && before.month === month && before.year === year) {
			return;
		}
		last.current = { day, month, year };
		onChange(last.current);
	});
	return null;
}

// The button Enter presses in a form's other fields. Disabled, it does nothing.
function submitButtonOf(element: HTMLElement): HTMLButtonElement | undefined {
	return Array.from(element.closest("form")?.elements ?? []).find(
		(item): item is HTMLButtonElement =>
			item instanceof HTMLButtonElement && item.type === "submit",
	);
}
