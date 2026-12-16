// SPEC-0023 P: the date field and its calendar, on their own (jsdom). AC-0023-01,
// -02, -04, -05, -06, -08, -22, -23, -29, -30, -31, -34, -35 and -38.
//
// Intended modules:
//   apps/web/src/lib/date-parts.ts       DateParts, partsOf, dateOf, EMPTY_DATE, isEmptyDate
//   apps/web/src/components/ui/inputs/date-picker.tsx
//       DatePicker({ label, defaultValue?, onChange, error?, disabled?, ref? })
//       `ref` has focus(). It reads the locale from next-intl; its words come from
//       `common.date-picker` of the messages.
//
// DOM facts the tests rely on (verified with react-aria-components in jsdom):
//   - the parts are role spinbutton, named "<part>, <label>" ("dia, Data"), inside a
//     role group; their text is the value or the placeholder, the slashes are
//     aria-hidden spans; the group's text content is the whole date shown;
//   - they take digits through native `beforeinput`: focus a part, then one
//     insertText InputEvent per digit on the focused element;
//   - the calendar button is named "Escolher data no calendário"; the calendar is a
//     role grid named after its month; days are role button inside role gridcell,
//     named "quarta-feira, 16 de dezembro de 2026", with "Hoje, " before today and
//     " selecionado" after the chosen one; the chosen gridcell has aria-selected.
// The calendar opens with a 200 ms animation, so tests wait for what they read.
import { getMessages, type Locale } from "@planici/i18n";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DatePicker } from "@/components/ui/inputs/date-picker";
import { type DateParts, partsOf } from "@/lib/date-parts";

// AC-0023-23 switches reduced motion per test; the rest of motion/react is real.
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async (importOriginal) => ({
	...(await importOriginal<typeof import("motion/react")>()),
	useReducedMotion: () => motion.reduced,
}));

beforeEach(() => {
	motion.reduced = false;
	// §10 preamble: today is 2026-12-16; only Date is faked, so waitFor keeps real timers
	vi.useFakeTimers({
		toFake: ["Date"],
		now: new Date("2026-12-16T12:00:00-03:00"),
	});
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

// ------------------------------------------------------------------ helpers

const changes: DateParts[] = [];

function mount(
	props: { defaultValue?: DateParts; error?: string; locale?: Locale } = {},
) {
	changes.length = 0;
	const locale = props.locale ?? "pt-BR";
	return render(
		<NextIntlClientProvider locale={locale} messages={getMessages(locale)}>
			<DatePicker
				label="Data"
				defaultValue={props.defaultValue}
				error={props.error}
				onChange={(parts) => changes.push(parts)}
			/>
			<button type="button">Fora</button>
		</NextIntlClientProvider>,
	);
}

const parts = () => screen.getAllByRole("spinbutton");
const part = (name: RegExp) => screen.getByRole("spinbutton", { name });
const day = () => part(/^dia\b/);
const month = () => part(/^mês\b/);

/** The date as shown: values and placeholders, with the slashes. */
function shown(): string {
	const group = parts()[0]?.closest('[role="group"]');
	if (!group) throw new Error("the date field has no parts");
	return (group.textContent ?? "").replace(/[‎‏⁦-⁩]/g, "");
}

function type(text: string) {
	for (const data of text) {
		const target = document.activeElement as HTMLElement;
		act(() => {
			target.dispatchEvent(
				new InputEvent("beforeinput", {
					data,
					inputType: "insertText",
					bubbles: true,
					cancelable: true,
				}),
			);
		});
	}
}

const key = (name: string, init: KeyboardEventInit = {}) =>
	fireEvent.keyDown(document.activeElement as Element, { key: name, ...init });

const calendarButton = () =>
	screen.getByRole("button", { name: "Escolher data no calendário" });

async function openCalendar() {
	fireEvent.click(calendarButton());
	return screen.findByRole("grid");
}

// ------------------------------------------------------------------ typing

describe("typing the date", () => {
	it("AC-0023-01 typing 01122026 in an empty Data reads 01/12/2026 and reports the date", () => {
		mount();
		act(() => day().focus());

		type("01122026");

		expect(shown()).toBe("01/12/2026");
		expect(changes.at(-1)).toEqual({ day: 1, month: 12, year: 2026 });
	});

	it("AC-0023-02 an empty Data shows dd/mm/aaaa", () => {
		mount();

		expect(shown()).toBe("dd/mm/aaaa");
		expect(changes).toHaveLength(0);
	});

	it("AC-0023-04 the up arrow on the day of 01/12/2026 reads 02/12/2026", () => {
		mount({ defaultValue: partsOf("2026-12-01") });
		act(() => day().focus());

		key("ArrowUp");

		expect(shown()).toBe("02/12/2026");
	});

	it("AC-0023-29 the right arrow moves focus from the day to the month, and the left arrow back", () => {
		mount({ defaultValue: partsOf("2026-12-01") });
		act(() => day().focus());

		key("ArrowRight");
		expect(document.activeElement).toBe(month());

		key("ArrowLeft");
		expect(document.activeElement).toBe(day());
	});

	it("AC-0023-30 the up arrow on day 31 of 31/12/2026 goes to 01/12/2026", () => {
		mount({ defaultValue: partsOf("2026-12-31") });
		act(() => day().focus());

		key("ArrowUp");

		expect(shown()).toBe("01/12/2026");
	});

	it("AC-0023-31 the up arrow on an empty day reads today's day, 16, and leaves month and year empty", () => {
		mount();
		act(() => day().focus());

		key("ArrowUp");

		expect(shown()).toBe("16/mm/aaaa");
	});

	it("AC-0023-35 the parts ask for the numeric keyboard", () => {
		mount();

		expect(parts()).toHaveLength(3);
		for (const el of parts())
			expect(el.getAttribute("inputmode")).toBe("numeric");
	});
});

// ------------------------------------------------------------------ the calendar

describe("the calendar", () => {
	it("AC-0023-05 opens on December 2026 with day 1 chosen and day 16 as today, weekdays from Sunday", async () => {
		mount({ defaultValue: partsOf("2026-12-01") });

		const grid = await openCalendar();

		expect(grid.getAttribute("aria-label") ?? grid.textContent).toMatch(
			/dezembro de 2026/,
		);
		const chosen = screen.getAllByRole("gridcell", { selected: true });
		expect(chosen).toHaveLength(1);
		expect(
			within(chosen[0] as HTMLElement).getByRole("button", {
				name: /^terça-feira, 1 de dezembro de 2026\b.*selecionado/,
			}),
		).toBeTruthy();
		expect(
			within(grid).getByRole("button", {
				name: /^Hoje, quarta-feira, 16 de dezembro de 2026/,
			}),
		).toBeTruthy();
		const sundayFirst = Array.from({ length: 7 }, (_, index) =>
			new Intl.DateTimeFormat("pt-BR", {
				weekday: "narrow",
				timeZone: "UTC",
			})
				.format(new Date(Date.UTC(2026, 11, 13 + index)))
				.toLowerCase(),
		);
		// the header row is hidden from assistive technology, so it is read from the DOM
		const initials = Array.from(grid.querySelectorAll("th")).map((header) =>
			(header.textContent ?? "").trim().charAt(0).toLowerCase(),
		);
		expect(initials).toEqual(sundayFirst);
	});

	it("AC-0023-06 with Data empty it opens on December 2026, no day chosen, focus on day 16", async () => {
		mount();

		const grid = await openCalendar();

		expect(grid.getAttribute("aria-label") ?? grid.textContent).toMatch(
			/dezembro de 2026/,
		);
		expect(screen.queryAllByRole("gridcell", { selected: true })).toHaveLength(
			0,
		);
		await waitFor(() =>
			expect(document.activeElement?.getAttribute("aria-label")).toMatch(
				/^Hoje, quarta-feira, 16 de dezembro de 2026/,
			),
		);
	});

	it("AC-0023-08 'Próximo mês' shows January 2027 and leaves Data unchanged", async () => {
		mount({ defaultValue: partsOf("2026-12-01") });
		await openCalendar();

		fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));

		await waitFor(() =>
			expect(screen.getByRole("grid").getAttribute("aria-label")).toMatch(
				/janeiro de 2027/,
			),
		);
		expect(shown()).toBe("01/12/2026");
	});

	it("AC-0023-38 with a three-digit year the calendar shows December 2026, no day chosen, focus on day 16", async () => {
		mount();
		act(() => day().focus());
		type("0112202");
		expect(shown()).toBe("01/12/202");

		const grid = await openCalendar();

		expect(grid.getAttribute("aria-label") ?? grid.textContent).toMatch(
			/dezembro de 2026/,
		);
		expect(screen.queryAllByRole("gridcell", { selected: true })).toHaveLength(
			0,
		);
		await waitFor(() =>
			expect(document.activeElement?.getAttribute("aria-label")).toMatch(
				/^Hoje, quarta-feira, 16 de dezembro de 2026/,
			),
		);
	});
});

// ------------------------------------------------------------------ names, errors, motion

describe("what assistive technology reads", () => {
	it("AC-0023-22 each part is named with its part, the label and its value; the button is named", () => {
		mount({ defaultValue: partsOf("2026-12-01") });

		const names = [
			[/^dia\b.*\bData\b/, "1"],
			[/^mês\b.*\bData\b/, "12"],
			[/^ano\b.*\bData\b/, "2026"],
		] as const;
		for (const [name, value] of names) {
			expect(part(name).getAttribute("aria-valuenow")).toBe(value);
		}
		expect(calendarButton()).toBeTruthy();
	});

	it("AC-0023-34 with an error, every part is invalid and described by the message", () => {
		mount({ error: "Informe a data." });

		const message = screen.getByRole("alert");
		expect(message.textContent).toBe("Informe a data.");
		for (const el of parts()) {
			expect(el.getAttribute("aria-invalid")).toBe("true");
			const ids = (el.getAttribute("aria-describedby") ?? "").split(" ");
			expect(ids).toContain(message.id);
		}
	});
});

describe("AC-0023-23 reduced motion", () => {
	/** Scale and opacity of the calendar and everything around it, read at each change to the page. */
	function recordCalendar() {
		const scales: number[] = [];
		const opacities: number[] = [];
		const observer = new MutationObserver(() => {
			let el: HTMLElement | null = document.querySelector('[role="grid"]');
			while (el && el !== document.body) {
				const scale = /scale\(\s*([\d.]+)/.exec(el.style.transform)?.[1];
				if (scale) scales.push(Number(scale));
				if (el.style.opacity !== "") opacities.push(Number(el.style.opacity));
				el = el.parentElement;
			}
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["style"],
		});
		return { scales, opacities, stop: () => observer.disconnect() };
	}

	it("AC-0023-23 with reduced motion the calendar fades in without changing size", async () => {
		motion.reduced = true;
		mount({ defaultValue: partsOf("2026-12-01") });
		const record = recordCalendar();

		await openCalendar();
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 400));
		});
		record.stop();

		// it fades: transparent first, opaque at the end
		expect(record.opacities.length).toBeGreaterThan(0);
		expect(Math.min(...record.opacities)).toBeLessThan(1);
		expect(record.opacities.at(-1)).toBe(1);
		// and never changes size
		expect(record.scales.every((scale) => scale === 1)).toBe(true);
	});
});
