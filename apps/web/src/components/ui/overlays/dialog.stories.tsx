import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview";
import { Button } from "../actions/button";
import { Dialog } from "./dialog";

// SPEC-0020: the parts of the dialog that need a real browser: sizes, timing,
// Tab order, and the looks of its buttons. The rest is in tests/dialog.test.tsx.

type Width = "sm" | "md" | "lg";

function Demo({
	width,
	modal = true,
	dismissOnBackdrop = true,
	long = false,
	inertActions = false,
}: Readonly<{
	width?: Width;
	modal?: boolean;
	dismissOnBackdrop?: boolean;
	long?: boolean;
	// the actions do nothing, so a press can be held and judged by its look
	inertActions?: boolean;
}>) {
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);
	const act = inertActions ? undefined : close;
	return (
		<div className="flex gap-2 p-4">
			<Button variant="primary" text="Abrir" onPress={() => setOpen(true)} />
			<Button variant="secondary" text="Fora" />
			<Dialog
				open={open}
				onClose={act ?? (() => undefined)}
				width={width}
				modal={modal}
				dismissOnBackdrop={dismissOnBackdrop}
				title="Excluir cliente Ana"
				description="Esta ação não pode ser desfeita."
				closeLabel="Fechar"
				footer={
					<>
						<Button variant="secondary" text="Cancelar" onPress={act} />
						<Button variant="danger" text="Confirmar" onPress={act} />
						<Button variant="primary" text="Indisponível" disabled />
						<Button variant="primary" text="Último controle" onPress={act} />
					</>
				}
			>
				{/* the same standard buttons, as the looks to compare the footer's with */}
				<div className="flex gap-2">
					<Button variant="subtle" text="Referência subtle" />
					<Button variant="secondary" text="Referência secondary" />
					<Button variant="danger" text="Referência danger" />
					<Button variant="primary" text="Referência disabled" disabled />
				</div>
				{long &&
					Array.from({ length: 24 }, (_, index) => (
						<p key={`line-${index + 1}`} className="font-body-sm">
							Linha {index + 1} do conteúdo longo do diálogo.
						</p>
					))}
			</Dialog>
		</div>
	);
}

const meta = preview.meta({
	title: "UI/Dialog",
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

type User = ReturnType<typeof userEvent.setup>;

async function openDialog(canvasElement: HTMLElement, user: User) {
	await user.click(
		await bodyOf(canvasElement).findByRole("button", { name: "Abrir" }),
	);
	const panel = await bodyOf(canvasElement).findByRole("dialog");
	// the accessibility check reads colors, which are faint until it has entered
	await waitFor(() => {
		expect(getComputedStyle(panel).opacity).toBe("1");
		expect(scaleOf(panel)).toBeCloseTo(1, 3);
	});
	return panel;
}

const panelOf = () => document.querySelector<HTMLElement>('[role="dialog"]');
const backdropOf = () => document.querySelector<HTMLElement>(".bg-blanket");

function scaleOf(el: HTMLElement): number {
	return new DOMMatrix(getComputedStyle(el).transform).a;
}

type Sample = { t: number; panel: number; scale: number; backdrop: number };

/**
 * Reads the panel and the backdrop at every frame, from `start` until
 * `stop()`. What it reads is the live computed style, not a timer's guess.
 */
function sampleFrames() {
	const start = performance.now();
	const samples: Sample[] = [];
	let running = true;
	const frame = () => {
		const panel = panelOf();
		const backdrop = backdropOf();
		if (panel && backdrop) {
			samples.push({
				t: performance.now() - start,
				panel: Number(getComputedStyle(panel).opacity),
				scale: scaleOf(panel),
				backdrop: Number(getComputedStyle(backdrop).opacity),
			});
		}
		if (running) requestAnimationFrame(frame);
	};
	requestAnimationFrame(frame);
	return {
		samples,
		stop: () => {
			running = false;
		},
	};
}

const settled = (s: Sample) =>
	s.panel > 0.999 && s.scale > 0.999 && s.backdrop > 0.999;

// Waits until the element's own transitions have ended, however slow the browser is.
async function transitionsEnded(el: HTMLElement) {
	const running = () =>
		el.getAnimations().filter(({ playState }) => playState === "running");
	do {
		// two frames: the new state is painted and its transitions have started
		await new Promise((resolve) =>
			requestAnimationFrame(() => requestAnimationFrame(resolve)),
		);
		await Promise.allSettled(running().map(({ finished }) => finished));
	} while (running().length > 0);
}

const COLOR = (el: Element, property: "backgroundColor" | "outlineColor") =>
	getComputedStyle(el)[property];

// ------------------------------------------------------------------ opening and closing

export const Opening = meta.story({
	name: "AC-0020-01 opening: backdrop and panel reach full opacity and size 200 ms after the press",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const open = await bodyOf(canvasElement).findByRole("button", {
			name: "Abrir",
		});
		const frames = sampleFrames();

		await user.click(open);
		await waitFor(() => {
			const last = frames.samples.at(-1);
			expect(last && settled(last)).toBe(true);
		});
		frames.stop();

		const first = frames.samples[0];
		expect(first?.panel).toBeLessThan(1);
		expect(first?.backdrop).toBeLessThan(1);
		// it grows from 96%
		expect(first?.scale).toBeLessThan(1);
		expect(Math.min(...frames.samples.map((s) => s.scale))).toBeGreaterThan(
			0.95,
		);
		const end = frames.samples.find(settled);
		expect(end?.t).toBeGreaterThanOrEqual(190);
		expect(end?.t).toBeLessThanOrEqual(450);
	},
});

export const Closing = meta.story({
	name: "AC-0020-02 closing: shrinks to 96% and is removed after 200 ms",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const panel = await openDialog(canvasElement, user);
		await waitFor(() => expect(getComputedStyle(panel).opacity).toBe("1"));
		await waitFor(() => expect(scaleOf(panel)).toBeCloseTo(1, 3));
		const cancel = within(panel).getByRole("button", { name: "Cancelar" });
		const frames = sampleFrames();

		await user.click(cancel);
		await waitFor(() => expect(panelOf()).toBeNull());
		const removedAt = performance.now();
		frames.stop();

		const last = frames.samples.at(-1);
		expect(last).toBeTruthy();
		// the last frame is just before the removal: nearly 96% and nearly clear
		expect(last?.scale).toBeLessThan(0.985);
		expect(last?.scale).toBeGreaterThan(0.95);
		expect(last?.panel).toBeLessThan(0.15);
		expect(last?.backdrop).toBeLessThan(0.15);
		expect(last?.t).toBeGreaterThanOrEqual(150);
		expect(last?.t).toBeLessThanOrEqual(450);
		expect(backdropOf()).toBeNull();
		expect(removedAt).toBeGreaterThan(0);
	},
});

// ------------------------------------------------------------------ focus

export const ModalTab = meta.story({
	name: "AC-0020-04 Tab and Shift+Tab stay inside a modal dialog",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const panel = await openDialog(canvasElement, user);

		// the trap hands focus back from its guard in a focus handler, so each
		// press is judged where focus settles, not on the way
		const staysInside = () =>
			waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
		for (let index = 0; index < 14; index++) {
			await user.tab();
			await staysInside();
		}
		for (let index = 0; index < 14; index++) {
			await user.tab({ shift: true });
			await staysInside();
		}
	},
});

export const NonmodalTab = meta.story({
	name: "AC-0020-33 nonmodal: Tab on the last control leaves the dialog, which stays open",
	args: { modal: false, dismissOnBackdrop: false, width: "sm" },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const panel = await openDialog(canvasElement, user);
		const last = within(panel).getByRole("button", { name: "Último controle" });
		last.focus();
		expect(document.activeElement).toBe(last);

		await user.tab();

		expect(panel.contains(document.activeElement)).toBe(false);
		expect(panelOf()).toBe(panel);
	},
});

// ------------------------------------------------------------------ size

async function measure(canvasElement: HTMLElement, user: User, width: Width) {
	const panel = await openDialog(canvasElement, user);
	await waitFor(() => expect(scaleOf(panel)).toBeCloseTo(1, 3));
	const box = panel.getBoundingClientRect();
	const wall = backdropOf();
	const result = {
		width: box.width,
		left: box.left,
		backdrop: wall ? COLOR(wall, "backgroundColor") : null,
		wall: wall?.getBoundingClientRect(),
	};
	await user.click(within(panel).getByRole("button", { name: "Cancelar" }));
	await waitFor(() => expect(panelOf()).toBeNull());
	return { ...result, asked: width };
}

function blanketColor() {
	const probe = document.createElement("div");
	probe.className = "bg-blanket";
	document.body.append(probe);
	const color = getComputedStyle(probe).backgroundColor;
	probe.remove();
	return color;
}

export const SizeSmall = meta.story({
	name: "AC-0020-10 sm is 384 px at 1280 px wide",
	args: { width: "sm" },
	play: async ({ canvasElement }) => {
		const result = await measure(canvasElement, userEvent.setup(), "sm");
		expect(result.width).toBeCloseTo(384, 0);
		expect(result.backdrop).toBe(blanketColor());
		expect(blanketColor()).not.toBe("rgba(0, 0, 0, 0)");
	},
});

export const SizeMedium = meta.story({
	name: "AC-0020-10 md, the default, is 512 px at 1280 px wide",
	play: async ({ canvasElement }) => {
		const result = await measure(canvasElement, userEvent.setup(), "md");
		expect(result.width).toBeCloseTo(512, 0);
		expect(result.backdrop).toBe(blanketColor());
	},
});

export const SizeLarge = meta.story({
	name: "AC-0020-10 lg is 640 px at 1280 px wide",
	args: { width: "lg" },
	play: async ({ canvasElement }) => {
		const result = await measure(canvasElement, userEvent.setup(), "lg");
		expect(result.width).toBeCloseTo(640, 0);
		expect(result.backdrop).toBe(blanketColor());
	},
});

export const SizeOnPhone = meta.story({
	name: "AC-0020-10 at 360 px wide every width is the screen minus 32 px",
	globals: { viewport: { value: "phone", isRotated: false } },
	args: { width: "lg" },
	play: async ({ canvasElement }) => {
		expect(window.innerWidth).toBe(360);
		const result = await measure(canvasElement, userEvent.setup(), "lg");
		expect(result.width).toBeCloseTo(328, 0);
		expect(result.left).toBeCloseTo(16, 0);
		expect(result.backdrop).toBe(blanketColor());
		// the blanket covers the whole screen
		expect(result.wall?.width).toBe(360);
		expect(result.wall?.height).toBe(640);
	},
});

export const LongContent = meta.story({
	name: "AC-0020-23 long content at 360 × 640: the panel fits with 16 px at each side and the last control can be reached",
	globals: { viewport: { value: "phone", isRotated: false } },
	args: { width: "md", long: true },
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const panel = await openDialog(canvasElement, user);
		await waitFor(() => expect(scaleOf(panel)).toBeCloseTo(1, 3));

		const box = panel.getBoundingClientRect();
		expect(box.left).toBeGreaterThanOrEqual(15.5);
		expect(window.innerWidth - box.right).toBeGreaterThanOrEqual(15.5);
		expect(box.top).toBeGreaterThanOrEqual(15.5);
		expect(window.innerHeight - box.bottom).toBeGreaterThanOrEqual(15.5);

		const last = within(panel).getByRole("button", { name: "Último controle" });
		last.scrollIntoView({ block: "end" });
		await waitFor(() => {
			const control = last.getBoundingClientRect();
			expect(control.bottom).toBeLessThanOrEqual(box.bottom + 1);
			expect(control.top).toBeGreaterThanOrEqual(box.top - 1);
		});
	},
});

// ------------------------------------------------------------------ close control

export const CloseControlWide = meta.story({
	name: "AC-0020-24 at 1280 px the close control shows Fechar and the key Esc",
	play: async ({ canvasElement }) => {
		const panel = await openDialog(canvasElement, userEvent.setup());

		const close = within(panel).getByRole("button", { name: "Fechar Esc" });
		expect(close.textContent).toContain("Fechar");
		expect(close.querySelector("kbd")?.textContent).toBe("Esc");
		expect(close.querySelector("svg")).toBeNull();
	},
});

export const CloseControlNarrow = meta.story({
	name: "AC-0020-25 at 360 px the close control shows the × and no key",
	globals: { viewport: { value: "phone", isRotated: false } },
	play: async ({ canvasElement }) => {
		const panel = await openDialog(canvasElement, userEvent.setup());

		const close = within(panel).getByRole("button", { name: "Fechar" });
		expect(close.querySelector("svg")).toBeTruthy();
		expect(close.querySelector("kbd")).toBeNull();
		expect(close.textContent?.trim()).toBe("");
	},
});

// ------------------------------------------------------------------ looks

// The looks are the standard button's own: the dialog's button and a standard
// button of the same style, side by side in the panel, take the same colors.

// CSS `:hover` and `:active` follow the browser's own pointer and keyboard, which
// the synthetic events of `userEvent` from storybook/test do not move. These
// two go through the Vitest browser's real input (Playwright's). A held Space on
// a focused button is a real `:active`, as a held mouse button is.
async function realInput() {
	const { userEvent: real } = await import("vitest/browser");
	return real;
}

// To the empty corner. `unhover` goes to the middle of the page, which is on a
// button of the dialog.
async function mouseAway() {
	const real = await realInput();
	await real.hover(document.body, { position: { x: 1, y: 1 } });
}

async function looksMatch(control: HTMLElement, reference: HTMLElement) {
	const real = await realInput();
	const at = (el: HTMLElement) => ({
		background: COLOR(el, "backgroundColor"),
		border: getComputedStyle(el).borderTopColor,
		color: getComputedStyle(el).color,
	});
	// the mouse may still be where an earlier test left it, on either button
	await mouseAway();
	await transitionsEnded(control);
	await transitionsEnded(reference);
	const rest = at(control);
	expect(rest).toEqual(at(reference));

	// hover
	await real.hover(control);
	await transitionsEnded(control);
	const hovered = at(control);
	await mouseAway();
	await real.hover(reference);
	await transitionsEnded(reference);
	expect(at(reference)).toEqual(hovered);
	await mouseAway();
	await transitionsEnded(reference);

	// press
	control.focus();
	await real.keyboard("{Space>}");
	await transitionsEnded(control);
	const pressed = at(control);
	await real.keyboard("{/Space}");
	control.blur();
	reference.focus();
	await real.keyboard("{Space>}");
	await transitionsEnded(reference);
	expect(at(reference)).toEqual(pressed);
	await real.keyboard("{/Space}");
	reference.blur();
	await transitionsEnded(reference);

	return { rest, hovered, pressed };
}

async function focusLooksMatch(
	user: User,
	control: HTMLElement,
	reference: HTMLElement,
) {
	control.blur();
	// a keyboard arrival shows the focus ring
	for (
		let index = 0;
		index < 20 && document.activeElement !== control;
		index++
	) {
		await user.tab();
	}
	expect(document.activeElement).toBe(control);
	await transitionsEnded(control);
	const focused = {
		style: getComputedStyle(control).outlineStyle,
		width: getComputedStyle(control).outlineWidth,
		color: COLOR(control, "outlineColor"),
	};
	expect(focused.style).not.toBe("none");
	for (
		let index = 0;
		index < 20 && document.activeElement !== reference;
		index++
	) {
		await user.tab();
	}
	expect(document.activeElement).toBe(reference);
	await transitionsEnded(reference);
	expect({
		style: getComputedStyle(reference).outlineStyle,
		width: getComputedStyle(reference).outlineWidth,
		color: COLOR(reference, "outlineColor"),
	}).toEqual(focused);
}

export const CloseControlLooks = meta.story({
	args: { inertActions: true },
	name: "AC-0020-27 the close control has the subtle button's hover, press and focus looks",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const panel = await openDialog(canvasElement, user);
		await waitFor(() => expect(scaleOf(panel)).toBeCloseTo(1, 3));
		const close = within(panel).getByRole("button", { name: "Fechar Esc" });
		const reference = within(panel).getByRole("button", {
			name: "Referência subtle",
		});

		// the icon-only and the text forms differ in size, not in colors
		const { rest, hovered, pressed } = await looksMatch(close, reference);

		expect(hovered.background).not.toBe(rest.background);
		expect(pressed.background).not.toBe(rest.background);
		await focusLooksMatch(user, close, reference);
	},
});

export const ActionButtonLooks = meta.story({
	args: { inertActions: true },
	name: "AC-0020-28 action buttons have their hover, press, focus and disabled looks",
	play: async ({ canvasElement }) => {
		const user = userEvent.setup();
		const panel = await openDialog(canvasElement, user);
		await waitFor(() => expect(scaleOf(panel)).toBeCloseTo(1, 3));
		const button = (name: string) =>
			within(panel).getByRole("button", { name });

		const secondary = await looksMatch(
			button("Cancelar"),
			button("Referência secondary"),
		);
		expect(secondary.hovered.background).not.toBe(secondary.rest.background);

		const danger = await looksMatch(
			button("Confirmar"),
			button("Referência danger"),
		);
		expect(danger.hovered.background).not.toBe(danger.rest.background);
		expect(danger.pressed.background).not.toBe(danger.hovered.background);

		await focusLooksMatch(
			user,
			button("Cancelar"),
			button("Referência secondary"),
		);

		// disabled: same colors as the standard disabled button, and no hover change
		const disabled = button("Indisponível");
		const reference = button("Referência disabled");
		expect(disabled.hasAttribute("disabled")).toBe(true);
		expect(COLOR(disabled, "backgroundColor")).toBe(
			COLOR(reference, "backgroundColor"),
		);
		expect(getComputedStyle(disabled).cursor).toBe(
			getComputedStyle(reference).cursor,
		);
	},
});
