import { type ReactNode, useRef, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview";
import { type DateParts, dateOf, partsOf } from "../../../lib/date-parts";
import { Dialog } from "../overlays/dialog";
import { DatePicker } from "./date-picker";

// SPEC-0023 S: what needs a real browser: the calendar's keys and focus, where it
// opens, its size on a phone, and the correction of a date that does not exist.
// AC-0023-07, -09 to -13, -17, -21, -32, -33, -36 and -37. The date field's own
// behavior is in tests/date-picker.test.tsx. The calendar opens with a 200 ms
// animation: the stories wait for it before measuring or checking accessibility.

type DemoProps = {
	// "2026-12-01"; empty when missing
	start?: string;
	// the field inside the shared Dialog, which has another field to press
	inDialog?: boolean;
	// a form with "Agendar", which records the date it was sent with
	form?: boolean;
	// the field at the bottom of the page, where a calendar below it does not fit
	bottom?: boolean;
};

function Demo({
	start,
	inDialog = false,
	form = false,
	bottom = false,
}: Readonly<DemoProps>) {
	const [open, setOpen] = useState(true);
	const [sent, setSent] = useState<string[]>([]);
	const current = useRef<DateParts>(
		start ? partsOf(start) : { day: null, month: null, year: null },
	);

	const fields: ReactNode = (
		<form
			className="flex flex-col gap-4"
			onSubmit={(event) => {
				event.preventDefault();
				// read when the form is sent, not when it last rendered
				const date = dateOf(current.current) ?? "invalid";
				setSent((list) => [...list, date]);
			}}
		>
			<DatePicker
				label="Data"
				defaultValue={start ? partsOf(start) : undefined}
				onChange={(parts) => {
					current.current = parts;
				}}
			/>
			<label className="flex flex-col font-body-sm">
				Observações
				<input className="rounded-md border-2 border-border-input px-2 py-1" />
			</label>
			{form && (
				<button type="submit" className="font-body-sm">
					Agendar
				</button>
			)}
			<output aria-label="Enviado" className="font-body-sm">
				{sent.join(" ")}
			</output>
		</form>
	);

	if (inDialog) {
		return (
			<Dialog
				open={open}
				onClose={() => setOpen(false)}
				title="Novo agendamento"
				description="Escolha a data."
				closeLabel="Fechar"
			>
				{fields}
			</Dialog>
		);
	}
	return (
		<div className={bottom ? "flex h-screen flex-col justify-end p-4" : "p-4"}>
			{fields}
		</div>
	);
}

const meta = preview.meta({
	title: "UI/DatePicker",
	component: Demo,
	parameters: {
		layout: "fullscreen",
		viewport: {
			options: {
				wide: { name: "Wide", styles: { width: "1280px", height: "800px" } },
				phone: { name: "Phone", styles: { width: "360px", height: "640px" } },
			},
		},
	},
	globals: { viewport: { value: "wide", isRotated: false } },
});

// ------------------------------------------------------------------ helpers

const bodyOf = (canvasElement: HTMLElement) =>
	within(canvasElement.ownerDocument.body);

const OPEN = "Escolher data no calendário";

/** The date as shown: values and placeholders, with the slashes. */
function shown(body: ReturnType<typeof bodyOf>): string {
	const group = body.getAllByRole("spinbutton")[0]?.closest('[role="group"]');
	if (!group) throw new Error("the date field has no parts");
	return (group.textContent ?? "").replace(/[‎‏⁦-⁩]/g, "");
}

const grid = () => document.querySelector<HTMLElement>('[role="grid"]');

/** The calendar has entered: it and what holds it are opaque and at full size. */
async function entered() {
	await waitFor(() => {
		const el = grid();
		expect(el).toBeTruthy();
		for (let up = el; up; up = up.parentElement) {
			expect(Number(getComputedStyle(up).opacity)).toBe(1);
			expect(new DOMMatrix(getComputedStyle(up).transform).a).toBeCloseTo(1, 3);
		}
	});
	return grid() as HTMLElement;
}

async function openWithButton(
	body: ReturnType<typeof bodyOf>,
	user: ReturnType<typeof userEvent.setup>,
) {
	await user.click(body.getByRole("button", { name: OPEN }));
	return entered();
}

/** The name a day has in the calendar, "terça-feira, 15 de dezembro de 2026". */
const dayName = (date: string) =>
	new Intl.DateTimeFormat("pt-BR", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(`${date}T00:00:00Z`));

const focusedDay = () =>
	document.activeElement?.getAttribute("aria-label") ?? "";

async function typeIn(
	body: ReturnType<typeof bodyOf>,
	user: ReturnType<typeof userEvent.setup>,
	digits: string,
) {
	const day = body.getAllByRole("spinbutton")[0] as HTMLElement;
	await user.click(day);
	await user.keyboard(digits);
}

const closed = () => waitFor(() => expect(grid()).toBeNull());

// ------------------------------------------------------------------ choosing and closing

export const ChooseDay = meta.story({
	name: "AC-0023-07 choosing day 20 fills Data, closes the calendar and focuses the button",
	args: { start: "2026-12-01" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		const calendar = await openWithButton(body, user);

		await user.click(
			within(calendar).getByRole("button", {
				name: new RegExp(`^${dayName("2026-12-20")}`),
			}),
		);

		expect(shown(body)).toBe("20/12/2026");
		await closed();
		expect(document.activeElement).toBe(
			body.getByRole("button", { name: OPEN }),
		);
	},
});

const KEYS = [
	["{ArrowLeft}", "2026-12-15"],
	["{ArrowRight}", "2026-12-17"],
	["{ArrowUp}", "2026-12-09"],
	["{ArrowDown}", "2026-12-23"],
	["{Home}", "2026-12-13"],
	["{End}", "2026-12-19"],
	["{PageUp}", "2026-11-16"],
	["{PageDown}", "2027-01-16"],
] as const;

export const Keys = meta.story({
	name: "AC-0023-09 in the calendar, each key moves focus: arrows by day and week, Home and End to the week's ends, Page Up and Page Down by month",
	args: { start: "2026-12-16" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		for (const [key, date] of KEYS) {
			await openWithButton(body, user);
			await waitFor(() =>
				expect(focusedDay()).toContain(dayName("2026-12-16")),
			);

			await user.keyboard(key);

			await waitFor(() => expect(focusedDay()).toContain(dayName(date)));
			await user.keyboard("{Escape}");
			await closed();
		}
	},
});

export const EnterChooses = meta.story({
	name: "AC-0023-10 Enter chooses the day in focus",
	args: { start: "2026-12-16" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await openWithButton(body, user);
		await user.keyboard("{ArrowRight}");
		await waitFor(() => expect(focusedDay()).toContain(dayName("2026-12-17")));

		await user.keyboard("{Enter}");

		expect(shown(body)).toBe("17/12/2026");
		await closed();
	},
});

export const SpaceChooses = meta.story({
	name: "AC-0023-10 Space chooses the day in focus",
	args: { start: "2026-12-16" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await openWithButton(body, user);
		await user.keyboard("{ArrowRight}");
		await waitFor(() => expect(focusedDay()).toContain(dayName("2026-12-17")));

		await user.keyboard(" ");

		expect(shown(body)).toBe("17/12/2026");
		await closed();
	},
});

export const AltDown = meta.story({
	name: "AC-0023-11 Alt + down arrow in Data opens the calendar on the chosen date and does not change it",
	args: { start: "2026-12-16" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await user.click(body.getAllByRole("spinbutton")[0] as HTMLElement);

		await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

		await entered();
		await waitFor(() => expect(focusedDay()).toContain(dayName("2026-12-16")));
		expect(shown(body)).toBe("16/12/2026");
		await user.keyboard("{Escape}");
		await closed();
	},
});

export const EscapeInDialog = meta.story({
	name: "AC-0023-12 Escape closes only the calendar: the dialog stays, Data is unchanged, focus is on the button",
	args: { start: "2026-12-01", inDialog: true },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		const dialog = await body.findByRole("dialog", {
			name: "Novo agendamento",
		});
		await openWithButton(body, user);

		await user.keyboard("{Escape}");

		await closed();
		expect(body.getByRole("dialog", { name: "Novo agendamento" })).toBe(dialog);
		expect(shown(body)).toBe("01/12/2026");
		expect(document.activeElement).toBe(
			body.getByRole("button", { name: OPEN }),
		);
	},
});

export const PressAnotherField = meta.story({
	name: "AC-0023-13 pressing Observações closes the calendar, keeps Data and moves focus to Observações",
	args: { start: "2026-12-01", inDialog: true },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await body.findByRole("dialog", { name: "Novo agendamento" });
		await openWithButton(body, user);
		const notes = body.getByLabelText("Observações");

		await user.click(notes);

		await closed();
		expect(shown(body)).toBe("01/12/2026");
		expect(document.activeElement).toBe(notes);
	},
});

export const EscapeFromPart = meta.story({
	name: "AC-0023-32 Escape after Alt + down arrow from the month returns focus to the month",
	args: { start: "2026-12-01" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		const month = body.getByRole("spinbutton", { name: /^mês\b/ });
		await user.click(month);
		await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
		await entered();

		await user.keyboard("{Escape}");

		await closed();
		expect(document.activeElement).toBe(month);
	},
});

// ------------------------------------------------------------------ a date that does not exist

export const CorrectOnLeaving = meta.story({
	name: "AC-0023-17 31/02/2026 stays as typed until the field is left, then reads 28/02/2026",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await typeIn(body, user, "31022026");
		expect(shown(body)).toBe("31/02/2026");

		await user.click(body.getByLabelText("Observações"));

		await waitFor(() => expect(shown(body)).toBe("28/02/2026"));
	},
});

export const CorrectBeforeButton = meta.story({
	name: "AC-0023-36 31/02/2026 and the calendar button: Data reads 28/02/2026 and the calendar shows fevereiro de 2026 with focus on day 28",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await typeIn(body, user, "31022026");

		const calendar = await openWithButton(body, user);

		expect(shown(body)).toBe("28/02/2026");
		expect(calendar.getAttribute("aria-label")).toMatch(/fevereiro de 2026/);
		await waitFor(() => expect(focusedDay()).toContain(dayName("2026-02-28")));
	},
});

export const CorrectBeforeAltDown = meta.story({
	name: "AC-0023-36 31/02/2026 and Alt + down arrow: Data reads 28/02/2026 and the calendar shows fevereiro de 2026 with focus on day 28",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await typeIn(body, user, "31022026");

		await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

		const calendar = await entered();
		expect(shown(body)).toBe("28/02/2026");
		expect(calendar.getAttribute("aria-label")).toMatch(/fevereiro de 2026/);
		await waitFor(() => expect(focusedDay()).toContain(dayName("2026-02-28")));
	},
});

export const EnterCorrectsFirst = meta.story({
	name: "AC-0023-37 Enter in Data with 31/02/2026 corrects it first and sends the form once, for 2026-02-28",
	args: { form: true },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await typeIn(body, user, "31022026");

		await user.keyboard("{Enter}");

		await waitFor(() =>
			expect(body.getByLabelText("Enviado").textContent).toBe("2026-02-28"),
		);
		expect(shown(body)).toBe("28/02/2026");
	},
});

export const AgendarCorrectsFirst = meta.story({
	name: "AC-0023-37 'Agendar' with 31/02/2026 corrects the date first and sends the form once, for 2026-02-28",
	args: { form: true },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		await typeIn(body, user, "31022026");

		await user.click(body.getByRole("button", { name: "Agendar" }));

		await waitFor(() =>
			expect(body.getByLabelText("Enviado").textContent).toBe("2026-02-28"),
		);
		expect(shown(body)).toBe("28/02/2026");
	},
});

// ------------------------------------------------------------------ where it opens, and how big

export const PhoneFits = meta.story({
	name: "AC-0023-21 on 360 × 640 the calendar is inside the screen, without sideways scrolling, every day reachable, cells of 40 × 40 px",
	args: { start: "2026-12-01" },
	globals: { viewport: { value: "phone", isRotated: false } },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);

		const calendar = await openWithButton(body, user);

		const box = calendar.getBoundingClientRect();
		expect(box.left).toBeGreaterThanOrEqual(0);
		expect(box.right).toBeLessThanOrEqual(window.innerWidth);
		expect(box.top).toBeGreaterThanOrEqual(0);
		expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
		const page = document.documentElement;
		expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
		const days = within(calendar).getAllByRole("button");
		expect(days.length).toBeGreaterThanOrEqual(31);
		for (const day of days) {
			day.scrollIntoView({ block: "nearest" });
			const cell = day.getBoundingClientRect();
			expect(cell.width).toBeGreaterThanOrEqual(40);
			expect(cell.height).toBeGreaterThanOrEqual(40);
			expect(cell.left).toBeGreaterThanOrEqual(0);
			expect(cell.right).toBeLessThanOrEqual(window.innerWidth);
			expect(cell.top).toBeGreaterThanOrEqual(0);
			expect(cell.bottom).toBeLessThanOrEqual(window.innerHeight);
		}
	},
});

export const OpensAbove = meta.story({
	name: "AC-0023-33 where the calendar fits above Data but not below it, it opens above, inside the screen",
	args: { start: "2026-12-01", bottom: true },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const body = bodyOf(canvasElement);
		const field = body.getAllByRole("spinbutton")[0]?.closest('[role="group"]');

		const calendar = await openWithButton(body, user);

		const box = calendar.getBoundingClientRect();
		expect(box.bottom).toBeLessThanOrEqual(
			(field as HTMLElement).getBoundingClientRect().top,
		);
		expect(box.top).toBeGreaterThanOrEqual(0);
	},
});
