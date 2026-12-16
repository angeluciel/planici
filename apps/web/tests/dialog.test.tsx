// SPEC-0020 (unit part): the shared Dialog, driven through a small host that
// stands for a feature screen (a list row opens a dialog about a record).
// Geometry, real durations, Tab order and hover looks belong to the stories in
// src/components/ui/overlays/dialog.stories.tsx, because jsdom has no layout.
//
// Every behavior runs twice, the two ways a host can use Dialog:
//   kept     <Dialog open={open} />, always mounted, `open` toggled;
//   mounted  <AnimatePresence>{open && <Dialog open />}</AnimatePresence>.
//
// Presses: `press()` sends what reads as the keyboard (`detail: 0`);
// `mousePress()` sends what a mouse sends, focus included.
//
// jsdom delivers events to inert elements, a browser does not. `pressLikeABrowser`
// below drops a press on anything inert or with `pointer-events: none`, so a
// "second press" is judged as a person would produce it.
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { AnimatePresence } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	onTestFinished,
	vi,
} from "vitest";
import { Button } from "@/components/ui/actions/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { restoreScreen, setScreen } from "./forms-harness";
import { press, pressEscape } from "./shell-harness";

// R3 and AC-0020-03 switch reduced motion per test; the rest of motion/react is real.
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async (importOriginal) => ({
	...(await importOriginal<typeof import("motion/react")>()),
	useReducedMotion: () => motion.reduced,
}));

beforeEach(() => {
	motion.reduced = false;
	effects.length = 0;
});
afterEach(() => {
	cleanup();
	restoreScreen();
	vi.restoreAllMocks();
	history.replaceState({}, "", "/");
});

// ------------------------------------------------------------------ helpers

/** What the host's actions did, in order. */
const effects: string[] = [];

type Deferred = {
	promise: Promise<void>;
	resolve: () => void;
	reject: () => void;
};
function deferred(): Deferred {
	let resolve!: () => void;
	let reject!: () => void;
	const promise = new Promise<void>((res, rej) => {
		resolve = res;
		reject = () => rej(new Error("request failed"));
	});
	return { promise, resolve, reject };
}

type Mode = "kept" | "mounted";
const MODES: Mode[] = ["kept", "mounted"];

type HostProps = {
	mode: Mode;
	/**
	 * What "Confirmar" does:
	 *   close     closes at once and sets the result;
	 *   busy      blocks dismissal until `request` settles, closes on success and
	 *             keeps the dialog open on failure;
	 *   navigate  closes and opens another page (a new address and a new heading).
	 */
	action?: "close" | "busy" | "navigate";
	request?: Deferred;
	/** The other page's heading shows only 150 ms after the page changes. */
	lateHeading?: boolean;
};

const handle: { removeRow: () => void } = { removeRow: () => undefined };

function Host({
	mode,
	action = "close",
	request,
	lateHeading = false,
}: Readonly<HostProps>) {
	const [target, setTarget] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [rowVisible, setRowVisible] = useState(true);
	const [result, setResult] = useState("nenhum");
	const [page, setPage] = useState<"list" | "detail">("list");
	const [headingReady, setHeadingReady] = useState(!lateHeading);

	handle.removeRow = () => setRowVisible(false);

	useEffect(() => {
		if (page !== "detail" || !lateHeading) return;
		const timer = setTimeout(() => setHeadingReady(true), 150);
		return () => clearTimeout(timer);
	}, [page, lateHeading]);

	async function confirm() {
		effects.push(`confirmou ${target}`);
		if (action === "close") {
			setResult("feito");
			setTarget(null);
			return;
		}
		if (action === "navigate") {
			history.pushState({}, "", "/detalhe");
			setPage("detail");
			setTarget(null);
			return;
		}
		setBusy(true);
		try {
			await request?.promise;
			setResult("feito");
			setTarget(null);
		} catch {
			// the dialog stays open, as after a failed request
		} finally {
			setBusy(false);
		}
	}

	const dialog = (name: string) => (
		<Dialog
			// kept: one dialog for every record, so closing does not replace it
			key={mode === "mounted" ? name : "kept"}
			open={mode === "mounted" ? true : target !== null}
			onClose={() => setTarget(null)}
			dismissible={!busy}
			title={`Excluir ${name}`}
			description={`Remove ${name} da lista.`}
			closeLabel="Fechar"
			footer={
				<>
					<Button
						variant="secondary"
						text="Cancelar"
						onPress={() => setTarget(null)}
					/>
					<Button variant="danger" text="Confirmar" onPress={confirm} />
				</>
			}
		>
			<input aria-label="Nome" />
			<p>Conteúdo de {name}</p>
		</Dialog>
	);

	let overlay: ReactNode;
	if (mode === "mounted") {
		overlay = (
			<AnimatePresence>{target !== null && dialog(target)}</AnimatePresence>
		);
	} else {
		// In this mode the caller clears its record when the dialog closes, so the
		// props it passes change at that moment.
		overlay = dialog(target ?? "");
	}

	return (
		<>
			<main>
				{page === "list" ? (
					<>
						<h1>Clientes</h1>
						{rowVisible && (
							<>
								<button type="button" onClick={() => setTarget("Ana")}>
									Abrir Ana
								</button>
								<button type="button" onClick={() => setTarget("Bia")}>
									Abrir Bia
								</button>
							</>
						)}
						<button type="button">Outro</button>
						<p>Resultado: {result}</p>
					</>
				) : (
					<>
						{headingReady && <h1>Detalhe</h1>}
						<p>Carregando</p>
					</>
				)}
			</main>
			{overlay}
		</>
	);
}

function mount(props: HostProps) {
	return render(<Host {...props} />);
}

const opener = (name = "Abrir Ana") =>
	screen.getByRole("button", { name }) as HTMLElement;
// getByRole skips inert and aria-hidden content; a dialog that is leaving may be both.
const anyDialog = () => screen.queryByRole("dialog", { hidden: true });
const backdrop = () => document.querySelector<HTMLElement>(".bg-blanket");
const waitGone = () => waitFor(() => expect(anyDialog()).toBeNull());
const dialogNamed = (name: string) => screen.getByRole("dialog", { name });
const closeControl = () => screen.queryByRole("button", { name: /^Fechar/ });

/**
 * A mouse press: `pointerdown` typed as a mouse, `mousedown`, then `click`
 * with `detail: 1`. A browser also focuses what a mouse press lands on.
 */
function mousePress(target: Element) {
	fireEvent.pointerDown(target, {
		pointerType: "mouse",
		pointerId: 1,
		isPrimary: true,
		button: 0,
	});
	fireEvent.mouseDown(target, { button: 0 });
	const focusable = target.closest<HTMLElement>("button, a[href], [tabindex]");
	if (focusable && !focusable.hasAttribute("disabled")) {
		act(() => focusable.focus());
	}
	fireEvent.click(target, { detail: 1, button: 0 });
}

/** A press that reaches the element only if a browser would deliver it. */
function pressLikeABrowser(target: HTMLElement) {
	for (let el: HTMLElement | null = target; el; el = el.parentElement) {
		if (el.hasAttribute("inert")) return;
		if (getComputedStyle(el).pointerEvents === "none") return;
	}
	mousePress(target);
}

async function open(name = "Abrir Ana") {
	mousePress(opener(name));
	return screen.findByRole("dialog", { name: `Excluir ${name.slice(6)}` });
}

const settle = (ms = 400) =>
	act(async () => {
		await new Promise((resolve) => setTimeout(resolve, ms));
	});

function pressBackdrop() {
	const el = backdrop();
	if (!el) throw new Error("no backdrop in the page");
	mousePress(el);
}

const leaveByKey = () => pressEscape(document.activeElement ?? document.body);

/** The scale in an inline `transform: scale(x)`; 1 when there is none. */
function scaleOf(el: HTMLElement): number {
	const match = /scale\(\s*([\d.]+)/.exec(el.style.transform);
	return match?.[1] ? Number(match[1]) : 1;
}
const opacityOf = (el: HTMLElement) =>
	el.style.opacity === "" ? 1 : Number(el.style.opacity);

/**
 * Every scale and opacity the panel and the backdrop take from now on, read at
 * each change to the page. It does not depend on when the test looks.
 */
function recordMotion() {
	const scales: number[] = [];
	const opacities: number[] = [];
	const observer = new MutationObserver(() => {
		const panel = document.querySelector<HTMLElement>('[role="dialog"]');
		if (panel) {
			scales.push(scaleOf(panel));
			opacities.push(opacityOf(panel));
		}
	});
	observer.observe(document.body, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["style"],
	});
	onTestFinished(() => observer.disconnect());
	return { scales, opacities };
}

// ------------------------------------------------------------------ the tests

describe.each(MODES)("Dialog (%s)", (mode) => {
	describe("AC-0020-02 closing", () => {
		it("AC-0020-02 is removed after closing, and not before the transition", async () => {
			mount({ mode });
			await open();

			press(screen.getByRole("button", { name: "Cancelar" }));

			// leaving: panel and backdrop are still in the page
			expect(anyDialog()).toBeTruthy();
			expect(backdrop()).toBeTruthy();
			await waitGone();
			await waitFor(() => expect(backdrop()).toBeNull());
		});
	});

	describe("AC-0020-03 reduced motion", () => {
		it("AC-0020-03 with reduced motion only opacity changes, opening and closing", async () => {
			motion.reduced = true;
			mount({ mode });
			const { scales, opacities } = recordMotion();

			await open();
			// it starts transparent and ends opaque
			expect(opacities[0]).toBe(0);
			await waitFor(() =>
				expect(opacityOf(dialogNamed("Excluir Ana"))).toBe(1),
			);
			const opening = opacities.length;

			leaveByKey();
			await waitGone();

			expect(new Set(scales)).toEqual(new Set([1]));
			expect(Math.min(...opacities.slice(opening))).toBeLessThan(1);
		});

		it("AC-0020-03 without reduced motion the panel opens from scale(0.96) and shrinks as it closes", async () => {
			motion.reduced = false;
			mount({ mode });
			const { scales } = recordMotion();

			const panel = await open();
			await waitFor(() => expect(scaleOf(panel)).toBe(1));
			expect(scales[0]).toBe(0.96);
			const opening = scales.length;

			leaveByKey();
			await waitGone();

			expect(Math.min(...scales.slice(opening))).toBeLessThan(1);
		});
	});

	describe("focus", () => {
		it("AC-0020-05 closing returns focus to the opening control", async () => {
			mount({ mode });
			await open();

			press(screen.getByRole("button", { name: "Cancelar" }));

			await waitFor(() => expect(document.activeElement).toBe(opener()));
		});

		it("AC-0020-05 Escape returns focus to the opening control", async () => {
			mount({ mode });
			await open();

			leaveByKey();

			await waitFor(() => expect(document.activeElement).toBe(opener()));
		});

		it("AC-0020-18 opening moves focus inside", async () => {
			mount({ mode });
			const panel = await open();

			await waitFor(() =>
				expect(panel.contains(document.activeElement)).toBe(true),
			);
		});

		it("AC-0020-37 when the page changes, focus is on the new page's heading", async () => {
			mount({ mode, action: "navigate" });
			await open();

			press(screen.getByRole("button", { name: "Confirmar" }));

			await waitFor(() =>
				expect(document.activeElement).toBe(
					screen.getByRole("heading", { name: "Detalhe" }),
				),
			);
		});

		it("AC-0020-37 when the new page's heading appears later, focus goes to it then", async () => {
			mount({ mode, action: "navigate", lateHeading: true });
			await open();

			press(screen.getByRole("button", { name: "Confirmar" }));

			expect(screen.queryByRole("heading", { name: "Detalhe" })).toBeNull();
			await waitFor(() =>
				expect(document.activeElement).toBe(
					screen.getByRole("heading", { name: "Detalhe" }),
				),
			);
		});

		it("AC-0020-17 when the opening control leaves, focus falls back to the page heading", async () => {
			mount({ mode });
			await open();
			press(screen.getByRole("button", { name: "Confirmar" }));
			await waitGone();
			// the row that opened the dialog is removed after the dialog is gone
			act(() => handle.removeRow());

			await waitFor(() =>
				expect(document.activeElement).toBe(
					screen.getByRole("heading", { name: "Clientes" }),
				),
			);
		});

		it("focus moved elsewhere by the user after closing is left alone", async () => {
			mount({ mode });
			await open();
			press(screen.getByRole("button", { name: "Confirmar" }));
			await waitGone();

			// the user presses another control before the row leaves
			const other = screen.getByRole("button", { name: "Outro" });
			mousePress(other);
			act(() => handle.removeRow());
			await settle();

			expect(document.activeElement).toBe(other);
		});
	});

	describe("busy", () => {
		it("AC-0020-08 busy: Escape does nothing", async () => {
			const request = deferred();
			mount({ mode, action: "busy", request });
			await open();
			press(screen.getByRole("button", { name: "Confirmar" }));

			leaveByKey();
			await settle();

			expect(anyDialog()).toBeTruthy();
			request.resolve();
		});

		it("AC-0020-14 busy: a backdrop press does nothing", async () => {
			const request = deferred();
			mount({ mode, action: "busy", request });
			await open();
			press(screen.getByRole("button", { name: "Confirmar" }));

			pressBackdrop();
			await settle();

			expect(anyDialog()).toBeTruthy();
			request.resolve();
		});

		it("AC-0020-15 busy: no close control until the operation settles", async () => {
			const request = deferred();
			mount({ mode, action: "busy", request });
			await open();
			expect(closeControl()).toBeTruthy();

			press(screen.getByRole("button", { name: "Confirmar" }));
			await waitFor(() => expect(closeControl()).toBeNull());

			request.reject();
			await waitFor(() => expect(closeControl()).toBeTruthy());
		});

		it("AC-0020-16 after a failure Escape closes it", async () => {
			const request = deferred();
			mount({ mode, action: "busy", request });
			await open();
			press(screen.getByRole("button", { name: "Confirmar" }));
			request.reject();
			await waitFor(() => expect(closeControl()).toBeTruthy());
			expect(anyDialog()).toBeTruthy();

			leaveByKey();

			await waitGone();
		});
	});

	describe("AC-0020-19 content while leaving", () => {
		it("AC-0020-19 title and content stay while leaving", async () => {
			mount({ mode });
			await open();
			fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
				target: { value: "An" },
			});

			press(screen.getByRole("button", { name: "Confirmar" }));

			// the host cleared its record; the panel still shows the last one
			const leaving = screen.getByRole("dialog", {
				name: "Excluir Ana",
				hidden: true,
			});
			expect(within(leaving).getByText("Conteúdo de Ana")).toBeTruthy();
			expect(within(leaving).getByText("Remove Ana da lista.")).toBeTruthy();
			expect(
				(
					within(leaving).getByRole("textbox", {
						name: "Nome",
						hidden: true,
					}) as HTMLInputElement
				).value,
			).toBe("An");
			await waitGone();
		});
	});

	describe("leaving", () => {
		it("AC-0020-20 two quick presses run the action once", async () => {
			mount({ mode });
			await open();
			const confirm = screen.getByRole("button", { name: "Confirmar" });

			pressLikeABrowser(confirm);
			pressLikeABrowser(confirm);
			await settle();

			expect(effects).toEqual(["confirmou Ana"]);
		});

		it("AC-0020-20 while leaving, the controls do not act", async () => {
			mount({ mode });
			await open();
			const confirm = screen.getByRole("button", { name: "Confirmar" });
			press(confirm);

			const leaving = screen.getByRole("dialog", { hidden: true });
			expect(
				leaving.hasAttribute("inert") || leaving.closest("[inert]") !== null,
			).toBe(true);
			await waitGone();
		});

		it.each([
			{ again: "Abrir Ana", shows: "Ana" },
			{ again: "Abrir Bia", shows: "Bia" },
		])("AC-0020-21 reopened for $shows while leaving, it is open and its controls work", async ({
			again,
			shows,
		}) => {
			mount({ mode });
			await open();
			press(screen.getByRole("button", { name: "Cancelar" }));
			expect(anyDialog()).toBeTruthy();

			// the opener works again as soon as the exit starts
			mousePress(opener(again));
			// the dialog that was leaving is gone; the one shown is open for good
			await settle(500);

			const panel = dialogNamed(`Excluir ${shows}`);
			expect(panel.hasAttribute("inert")).toBe(false);
			expect(within(panel).getByText(`Conteúdo de ${shows}`)).toBeTruthy();
			expect(screen.getAllByRole("dialog", { hidden: true })).toHaveLength(1);

			press(within(panel).getByRole("button", { name: "Cancelar" }));
			await waitGone();
		});

		it("AC-0020-21 reopened while leaving, the opening is not cut by the old exit", async () => {
			mount({ mode });
			await open("Abrir Ana");
			press(screen.getByRole("button", { name: "Cancelar" }));

			mousePress(opener("Abrir Bia"));

			await waitFor(() => expect(dialogNamed("Excluir Bia")).toBeTruthy());
			// field typed in the new one does not belong to the one that left
			expect(
				(screen.getByRole("textbox", { name: "Nome" }) as HTMLInputElement)
					.value,
			).toBe("");
		});

		it("AC-0020-22 the action runs before the exit ends", async () => {
			mount({ mode });
			await open();

			press(screen.getByRole("button", { name: "Confirmar" }));

			// no waiting: the host already shows the effect while the dialog leaves
			expect(effects).toEqual(["confirmou Ana"]);
			expect(screen.getByText("Resultado: feito")).toBeTruthy();
			expect(anyDialog()).toBeTruthy();
			await waitGone();
		});
	});

	describe("the close control", () => {
		it("AC-0020-24 1024 px or more: Fechar Esc, no ×", async () => {
			mount({ mode });
			const panel = await open();

			const close = within(panel).getByRole("button", { name: "Fechar Esc" });
			expect(close.textContent).toContain("Fechar");
			expect(close.querySelector("kbd")?.textContent).toBe("Esc");
			expect(close.querySelector("svg")).toBeNull();
			expect(
				within(panel).queryByRole("button", { name: "Fechar" }),
			).toBeNull();
		});

		it("AC-0020-24 in English it is named Close Esc", async () => {
			render(
				<Dialog
					open
					onClose={() => undefined}
					title="Delete Ana"
					closeLabel="Close"
				/>,
			);

			expect(
				await screen.findByRole("button", { name: "Close Esc" }),
			).toBeTruthy();
		});

		it("AC-0020-25 under 1024 px: ×, named Fechar", async () => {
			setScreen("narrow");
			mount({ mode });
			const panel = await open();

			const close = within(panel).getByRole("button", { name: "Fechar" });
			expect(close.querySelector("svg")).toBeTruthy();
			expect(close.querySelector("kbd")).toBeNull();
			expect(close.textContent?.trim()).toBe("");
		});

		it("AC-0020-25 in English it is named Close", async () => {
			setScreen("narrow");
			render(
				<Dialog
					open
					onClose={() => undefined}
					title="Delete Ana"
					closeLabel="Close"
				/>,
			);

			const close = await screen.findByRole("button", { name: "Close" });
			expect(close.querySelector("kbd")).toBeNull();
		});

		it("AC-0020-26 pressing Fechar Esc closes it", async () => {
			mount({ mode });
			await open();

			mousePress(screen.getByRole("button", { name: "Fechar Esc" }));

			await waitGone();
		});

		it("AC-0020-26 pressing the key hint itself closes it", async () => {
			mount({ mode });
			const panel = await open();
			const hint = within(panel)
				.getByRole("button", { name: "Fechar Esc" })
				.querySelector("kbd");
			if (!hint) throw new Error("no key hint in the close control");

			mousePress(hint);

			await waitGone();
		});

		it("AC-0020-26 on a narrow screen the × closes it", async () => {
			setScreen("narrow");
			mount({ mode });
			await open();

			mousePress(screen.getByRole("button", { name: "Fechar" }));

			await waitGone();
		});
	});

	describe("dismissal", () => {
		it("AC-0020-29 Escape closes it", async () => {
			mount({ mode });
			await open();

			leaveByKey();

			await waitGone();
		});

		it("AC-0020-30 a backdrop press closes it", async () => {
			mount({ mode });
			await open();

			pressBackdrop();

			await waitGone();
		});
	});
});

function SlowOpener({ answer }: Readonly<{ answer: Promise<void> }>) {
	const [step, setStep] = useState<"idle" | "loading" | "open">("idle");
	return (
		<main>
			<h1>Ficha</h1>
			<button
				type="button"
				disabled={step === "loading"}
				onClick={() => {
					setStep("loading");
					void answer.then(() => setStep("open"));
				}}
			>
				Salvar
			</button>
			<Dialog
				open={step === "open"}
				onClose={() => setStep("idle")}
				title="Publicar"
				closeLabel="Fechar"
			>
				Conteúdo
			</Dialog>
		</main>
	);
}

describe("Dialog opened after a request", () => {
	it("AC-0020-05 returns focus to a control that was disabled while its request ran", async () => {
		const answer = deferred();
		render(<SlowOpener answer={answer.promise} />);
		const opener = screen.getByRole("button", { name: "Salvar" });
		act(() => opener.focus());
		press(opener);
		// a browser takes focus from a control as it is disabled; jsdom does not
		const active = vi
			.spyOn(document, "activeElement", "get")
			.mockReturnValue(document.body);
		fireEvent.focusOut(opener, { relatedTarget: null });
		await act(async () => answer.resolve());
		active.mockRestore();
		const dialog = await screen.findByRole("dialog");

		pressEscape(dialog);

		await waitFor(() => expect(document.activeElement).toBe(opener));
	});
});

describe("Dialog accessibility", () => {
	it("AC-0020-09 named by its title and described by its description", async () => {
		mount({ mode: "kept" });
		const panel = await open();

		expect(panel).toBe(dialogNamed("Excluir Ana"));
		const describedBy = panel.getAttribute("aria-describedby");
		expect(describedBy).toBeTruthy();
		expect(document.getElementById(describedBy as string)?.textContent).toBe(
			"Remove Ana da lista.",
		);
	});
});
