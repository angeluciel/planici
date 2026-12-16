import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ConsentProvider, useConsent } from "./consent-provider";
import { PreferencesDialog } from "./preferences-dialog";

// SPEC-0022: the parts of the cookie preferences dialog that need a real
// browser: the keyboard on the cards and the layout of the cookie list at each
// width. The rest is in tests/consent-preferences.test.tsx.

function OpenPreferences() {
	const { openPreferences } = useConsent();
	return (
		<button type="button" onClick={openPreferences} className="m-4">
			Abrir preferências
		</button>
	);
}

function Demo() {
	return (
		<ConsentProvider initial={null}>
			<OpenPreferences />
			<PreferencesDialog />
		</ConsentProvider>
	);
}

const meta = preview.meta({
	title: "Consent/PreferencesDialog",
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

async function openDialog(canvasElement: HTMLElement) {
	await userEvent.click(
		await bodyOf(canvasElement).findByRole("button", {
			name: "Abrir preferências",
		}),
	);
	const panel = await bodyOf(canvasElement).findByRole("dialog");
	// the accessibility check reads colors, which are faint until it has entered
	await waitFor(() => expect(getComputedStyle(panel).opacity).toBe("1"));
	return panel;
}

/** The card's button, then its open content once the 200 ms opening has ended. */
async function openCard(panel: HTMLElement, name: string) {
	const button = within(panel).getByRole("button", { name });
	await userEvent.click(button);
	await waitFor(() =>
		expect(button.getAttribute("aria-expanded")).toBe("true"),
	);
	const id = button.getAttribute("aria-controls");
	const content = id ? document.getElementById(id) : null;
	if (!content) throw new Error(`the card "${name}" has no content`);
	// the element inside is what fades in
	await waitFor(() => {
		const moving = content.firstElementChild;
		if (!moving) throw new Error(`the card "${name}" is empty`);
		expect(getComputedStyle(moving).opacity).toBe("1");
	});
	return content;
}

const dataRows = (content: HTMLElement) =>
	within(within(content).getByRole("table"))
		.getAllByRole("row")
		.filter((row) => within(row).queryAllByRole("cell").length > 0);

// ------------------------------------------------------------------ keyboard

export const Keyboard = meta.story({
	name: "AC-0022-11 Enter and Space on a card's name open it, and aria-expanded follows",
	play: async ({ canvasElement }) => {
		const panel = await openDialog(canvasElement);
		const necessary = within(panel).getByRole("button", {
			name: "Necessários",
		});
		const preferences = within(panel).getByRole("button", {
			name: "Preferências",
		});

		necessary.focus();
		expect(necessary.getAttribute("aria-expanded")).toBe("false");
		await userEvent.keyboard("{Enter}");
		await waitFor(() =>
			expect(necessary.getAttribute("aria-expanded")).toBe("true"),
		);

		preferences.focus();
		expect(preferences.getAttribute("aria-expanded")).toBe("false");
		await userEvent.keyboard(" ");
		await waitFor(() =>
			expect(preferences.getAttribute("aria-expanded")).toBe("true"),
		);
		// the other card was not touched
		expect(necessary.getAttribute("aria-expanded")).toBe("true");

		await userEvent.keyboard(" ");
		await waitFor(() =>
			expect(preferences.getAttribute("aria-expanded")).toBe("false"),
		);
		// the accessibility check reads colors: let both cards finish moving
		await waitFor(() => {
			const closed = preferences.getAttribute("aria-controls") ?? "";
			const open = necessary.getAttribute("aria-controls") ?? "";
			const content = document.getElementById(open)?.firstElementChild;
			expect(document.getElementById(closed)?.childElementCount).toBe(0);
			if (!content) throw new Error("the open card is empty");
			expect(getComputedStyle(content).opacity).toBe("1");
		});
	},
});

// ------------------------------------------------------------------ layout

export const Narrow = meta.story({
	name: "AC-0022-15 at 360 px each cookie shows name and duration on one line and the purpose below, and nothing scrolls sideways",
	globals: { viewport: { value: "phone", isRotated: false } },
	play: async ({ canvasElement }) => {
		expect(window.innerWidth).toBe(360);
		const panel = await openDialog(canvasElement);
		const content = await openCard(panel, "Necessários");

		const rows = dataRows(content);
		expect(rows).toHaveLength(9);
		for (const row of rows) {
			const [name, purpose, duration] = within(row)
				.getAllByRole("cell")
				.map((cell) => cell.getBoundingClientRect());
			if (!name || !purpose || !duration) throw new Error("a cell is missing");
			// name and duration share a line
			expect(Math.abs(name.top - duration.top)).toBeLessThanOrEqual(2);
			expect(duration.left).toBeGreaterThan(name.left);
			// the purpose is under both
			expect(purpose.top).toBeGreaterThanOrEqual(
				Math.max(name.bottom, duration.bottom) - 1,
			);
		}

		// nothing in the dialog, nor the page, scrolls sideways
		for (const el of [
			panel,
			content,
			...panel.querySelectorAll<HTMLElement>("*"),
		]) {
			// text for screen readers only is clipped to 1 px on purpose
			if (el.clientWidth <= 1 && getComputedStyle(el).overflow === "hidden") {
				continue;
			}
			expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
		}
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
			window.innerWidth,
		);
	},
});

export const Wide = meta.story({
	name: "AC-0022-31 at 1280 px the cookies are in a table with the columns Cookie, Finalidade and Duração",
	play: async ({ canvasElement }) => {
		expect(window.innerWidth).toBe(1280);
		const panel = await openDialog(canvasElement);
		const content = await openCard(panel, "Necessários");

		const table = within(content).getByRole("table");
		const headers = within(table).getAllByRole("columnheader");
		expect(headers.map((cell) => cell.textContent?.trim())).toEqual([
			"Cookie",
			"Finalidade",
			"Duração",
		]);
		// the header is seen, in one row from left to right, over the columns of the data
		const boxes = headers.map((cell) => cell.getBoundingClientRect());
		for (const box of boxes) expect(box.width).toBeGreaterThan(0);
		expect(boxes[1]?.left).toBeGreaterThan(boxes[0]?.left ?? Infinity);
		expect(boxes[2]?.left).toBeGreaterThan(boxes[1]?.left ?? Infinity);
		expect(
			Math.abs((boxes[0]?.top ?? 0) - (boxes[2]?.top ?? 99)),
		).toBeLessThanOrEqual(2);
		const first = dataRows(content)[0];
		if (!first) throw new Error("no data row");
		const cells = within(first)
			.getAllByRole("cell")
			.map((cell) => cell.getBoundingClientRect());
		for (const [index, cell] of cells.entries()) {
			expect(
				Math.abs(cell.left - (boxes[index]?.left ?? Infinity)),
			).toBeLessThanOrEqual(2);
			expect(cell.top).toBeGreaterThanOrEqual((boxes[index]?.bottom ?? 0) - 1);
		}
		// in one row too: the cells of a data row share a line
		expect(
			Math.abs((cells[0]?.top ?? 0) - (cells[2]?.top ?? 99)),
		).toBeLessThanOrEqual(2);
	},
});
