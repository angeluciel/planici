// W-cview: SPEC-0004 AC-0004-14 (the dialog), -33 (partly), -64 to -70, -71
// (partly), AC-0002-23 (masked through protected-value) and SPEC-0017
// AC-0017-03, -06, -08 to -11 (the header's actions and its way back). The view
// page runs with the real client adapter and ClientActions; the BFF is faked by
// clients-harness. -33 and -71 are partly verified: no linked appointment
// exists, so `hasHistory` comes from the faked read (plan G-2). "Excluir" is in
// the header's menu (SPEC-0017 R4), disabled with the hint when there is history.
import type { ClientResponse } from "@planici/schemas";
import {
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClientViewPage } from "@/app/[lang]/(private)/orgs/[tenant]/clients/_components/client-view-page";
import {
	callsTo,
	client,
	clientPath,
	field,
	isDisabled,
	MASK,
	navigatedTo,
	never,
	on,
	openRecordMenu,
	pageHeader,
	recordMenuItems,
	renderClients,
	resetApi,
	restoreClientsScreen,
	serveClient,
	serveVersion,
	setClientsScreen,
	setRoute,
	stubFetch,
	systemFieldsOf,
	TENANT,
	tc,
} from "./clients-harness";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./clients-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@/i18n/navigation", async () =>
	(await import("./clients-harness")).i18nNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./clients-harness")).nextNavigationMock(),
);

beforeEach(() => {
	resetApi();
	stubFetch();
	setRoute({});
});
afterEach(() => {
	cleanup();
	restoreClientsScreen();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------------ helpers

const press = (target: Element) => {
	fireEvent.pointerDown(target);
	fireEvent.click(target);
};
const button = (name: string, root: ParentNode = document.body) =>
	within(root as HTMLElement).queryByRole("button", { name });
const INACTIVE_BADGE = () => screen.queryByText(tc("list.inactiveBadge"));
const post = (action: string) => callsTo("POST", `${clientPath()}/${action}`);

/** Serves the client (re-read from `box.current`) and opens its view page. */
async function openView(
	box: { current: ClientResponse },
	customs: ReturnType<typeof field>[] = [],
) {
	serveVersion(box.current.form.version, [
		...systemFieldsOf("clients"),
		...customs,
	]);
	serveClient(box);
	renderClients(<ClientViewPage clientId={box.current.id} />);
	await screen.findAllByText(box.current.name);
}

async function confirmInactivate() {
	press(screen.getByRole("button", { name: tc("inactivate.action") }));
	const dialog = await screen.findByRole("dialog");
	expect(
		within(dialog).getByText(tc("inactivate.confirm", { name: "Ana Souza" })),
	).toBeTruthy();
	press(
		within(dialog).getByRole("button", {
			name: tc("inactivate.confirmButton"),
		}),
	);
}

/** "Excluir" in the header's menu. */
async function openDeleteDialog() {
	await openRecordMenu("clients");
	fireEvent.click(
		await screen.findByRole("menuitem", { name: tc("delete.action") }),
	);
	const dialog = await screen.findByRole("dialog");
	const typed = within(dialog).getByLabelText(tc("delete.confirmLabel"));
	const confirm = () =>
		within(dialog).getByRole("button", { name: tc("delete.action") });
	return { dialog, typed, confirm };
}

// ------------------------------------------------------------------- delete

describe("Delete dialog", () => {
	it("AC-0004-14 enables [Excluir] only when the typed text is the client's exact name", async () => {
		await openView({ current: client() });
		const { typed, confirm } = await openDeleteDialog();

		expect(isDisabled(confirm())).toBe(true);
		fireEvent.change(typed, { target: { value: "Ana" } });
		expect(isDisabled(confirm())).toBe(true);
		fireEvent.change(typed, { target: { value: "Ana Souza" } });
		expect(isDisabled(confirm())).toBe(false);
		fireEvent.change(typed, { target: { value: "Ana Souz" } });
		expect(isDisabled(confirm())).toBe(true);
	});

	it("AC-0004-14 sends the typed name, then shows the deleted toast and returns to /clients on 204", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/delete`, { status: 204 });
		const { typed, confirm } = await openDeleteDialog();
		fireEvent.change(typed, { target: { value: "Ana Souza" } });

		press(confirm());

		await screen.findByText(tc("toast.deleted"));
		await waitFor(() =>
			expect(navigatedTo().join(" ")).toMatch(/\/clients(\s|$|")/),
		);
		expect(post("delete")).toHaveLength(1);
		expect(post("delete")[0]?.body).toEqual({ confirmName: "Ana Souza" });
	});

	it("AC-0004-68 disables [Excluir] with the in-progress copy and a spinner while the request is pending", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/delete`, never);
		const { typed, confirm } = await openDeleteDialog();
		fireEvent.change(typed, { target: { value: "Ana Souza" } });

		press(confirm());

		const busy = await screen.findByRole("button", {
			name: tc("delete.inProgress"),
		});
		expect(isDisabled(busy)).toBe(true);
		expect(busy.querySelector("svg")).not.toBeNull();
		expect(post("delete")).toHaveLength(1);
	});

	it("AC-0004-69 shows the delete error toast and keeps the client when deleting fails with 500", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/delete`, {
			status: 500,
			body: { error: "unexpected" },
		});
		const { typed, confirm } = await openDeleteDialog();
		fireEvent.change(typed, { target: { value: "Ana Souza" } });

		press(confirm());

		await screen.findByText(tc("delete.error"));
		expect(screen.getAllByText("Ana Souza").length).toBeGreaterThan(0);
		expect(navigatedTo().join(" ")).not.toContain("/orgs/");
		expect(post("delete")).toHaveLength(1);
	});

	it("AC-0004-71 / AC-0014-124 (partly) closes the dialog and reloads, offering Inativar and Excluir disabled with the hint, after 409 client.has-history", async () => {
		const box = { current: client({ hasHistory: false }) };
		await openView(box);
		on("POST", `${clientPath()}/delete`, {
			status: 409,
			body: { error: "client.has-history" },
		});
		const { typed, confirm } = await openDeleteDialog();
		fireEvent.change(typed, { target: { value: "Ana Souza" } });
		// an appointment is linked meanwhile: the reload reports history
		box.current = client({ hasHistory: true });

		press(confirm());

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() =>
			expect(callsTo("GET", clientPath()).length).toBeGreaterThanOrEqual(2),
		);
		await openRecordMenu("clients");
		const item = await screen.findByRole("menuitem", {
			name: tc("delete.action"),
			description: tc("delete.hasHistory"),
		});
		expect(item.getAttribute("aria-disabled")).toBe("true");
		expect(button(tc("inactivate.action"))).toBeTruthy();
	});
});

describe("Delete offer", () => {
	it("AC-0004-33 / AC-0014-123 (partly) offers Inativar, and Excluir disabled with the hint, when the client has history", async () => {
		await openView({ current: client({ hasHistory: true }) });

		await openRecordMenu("clients");

		const item = await screen.findByRole("menuitem", {
			name: tc("delete.action"),
			description: tc("delete.hasHistory"),
		});
		expect(item.getAttribute("aria-disabled")).toBe("true");
		expect(button(tc("inactivate.action"))).toBeTruthy();
	});
});

// ------------------------------------------------- header (SPEC-0017 R1, R4)

describe("Header actions", () => {
	it("AC-0017-06 an inactive client shows 'Inativo' and 'Reativar', and no 'Inativar'", async () => {
		await openView({ current: client({ status: "inactive" }) });

		const header = pageHeader();
		expect(within(header).getByText(tc("list.inactiveBadge"))).toBeTruthy();
		expect(tc("list.inactiveBadge")).toBe("Inativo");
		expect(button(tc("reactivate.action"), header)).toBeTruthy();
		expect(button(tc("inactivate.action"))).toBeNull();
	});

	it("AC-0017-08 the menu offers only 'Excluir', which opens the typed-name dialog", async () => {
		await openView({ current: client() });

		const menu = await openRecordMenu("clients");

		expect(recordMenuItems(menu)).toEqual([tc("delete.action")]);
		fireEvent.click(
			within(menu).getByRole("menuitem", { name: tc("delete.action") }),
		);
		const dialog = await screen.findByRole("dialog");
		expect(
			within(dialog).getByLabelText(tc("delete.confirmLabel")),
		).toBeTruthy();
	});

	it("AC-0017-09 with history 'Excluir' is disabled and described by the hint", async () => {
		await openView({ current: client({ hasHistory: true }) });

		await openRecordMenu("clients");

		const item = await screen.findByRole("menuitem", {
			name: tc("delete.action"),
			description: tc("delete.hasHistory"),
		});
		expect(item.getAttribute("aria-disabled")).toBe("true");
		fireEvent.click(item);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("AC-0017-10 on a narrow screen the menu offers 'Inativar' and 'Excluir', and the header 'Editar' but not 'Inativar'", async () => {
		setClientsScreen("narrow");
		await openView({ current: client() });

		const header = pageHeader();
		expect(
			within(header).getByRole("link", { name: tc("form.edit") }),
		).toBeTruthy();
		expect(button(tc("inactivate.action"), header)).toBeNull();
		const menu = await openRecordMenu("clients");
		expect(recordMenuItems(menu)).toEqual([
			tc("inactivate.action"),
			tc("delete.action"),
		]);
	});

	it("AC-0017-11 'Inativar' in the narrow menu asks for confirmation", async () => {
		setClientsScreen("narrow");
		await openView({ current: client() });
		const menu = await openRecordMenu("clients");

		fireEvent.click(
			within(menu).getByRole("menuitem", { name: tc("inactivate.action") }),
		);

		const dialog = await screen.findByRole("dialog");
		expect(
			within(dialog).getByText(tc("inactivate.confirm", { name: "Ana Souza" })),
		).toBeTruthy();
		expect(post("inactivate")).toHaveLength(0);
	});
});

// ----------------------------------------------------------------- inactivate

describe("Inativar", () => {
	it("AC-0004-64 disables the button with the in-progress copy and a spinner while the request is pending", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/inactivate`, never);

		await confirmInactivate();

		const busy = await screen.findByRole("button", {
			name: tc("inactivate.inProgress"),
		});
		expect(isDisabled(busy)).toBe(true);
		expect(busy.querySelector("svg")).not.toBeNull();
		expect(post("inactivate")).toHaveLength(1);
	});

	it("AC-0004-65 shows the error toast and keeps the client active when inactivating fails with 500", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/inactivate`, {
			status: 500,
			body: { error: "unexpected" },
		});

		await confirmInactivate();

		await screen.findByText(tc("inactivate.error"));
		expect(INACTIVE_BADGE()).toBeNull();
		expect(button(tc("reactivate.action"))).toBeNull();
		expect(button(tc("inactivate.action"))).toBeTruthy();
		expect(screen.getAllByText("Ana Souza").length).toBeGreaterThan(0);
	});

	it("AC-0004-70 reloads the client, showing it inactive, with the status-changed toast after 409 client.status-unchanged", async () => {
		const box = { current: client() };
		await openView(box);
		on("POST", `${clientPath()}/inactivate`, {
			status: 409,
			body: { error: "client.status-unchanged" },
		});
		// inactivated in another tab meanwhile
		box.current = client({ status: "inactive" });

		await confirmInactivate();

		await screen.findByText(tc("status.unchanged"));
		await waitFor(() => expect(INACTIVE_BADGE()).not.toBeNull());
		expect(button(tc("reactivate.action"))).toBeTruthy();
		expect(callsTo("GET", clientPath()).length).toBeGreaterThanOrEqual(2);
	});
});

// ----------------------------------------------------------------- reactivate

describe("Reativar", () => {
	const inactive = () => ({ current: client({ status: "inactive" }) });

	it("AC-0004-67 disables the button with the in-progress copy and a spinner while the request is pending", async () => {
		await openView(inactive());
		on("POST", `${clientPath()}/reactivate`, never);

		press(screen.getByRole("button", { name: tc("reactivate.action") }));

		const busy = await screen.findByRole("button", {
			name: tc("reactivate.inProgress"),
		});
		expect(isDisabled(busy)).toBe(true);
		expect(busy.querySelector("svg")).not.toBeNull();
		// no confirmation dialog for a reactivation
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(post("reactivate")).toHaveLength(1);
	});

	it("AC-0004-66 shows the error toast and keeps the client inactive when reactivating fails with 500", async () => {
		await openView(inactive());
		on("POST", `${clientPath()}/reactivate`, {
			status: 500,
			body: { error: "unexpected" },
		});

		press(screen.getByRole("button", { name: tc("reactivate.action") }));

		await screen.findByText(tc("reactivate.error"));
		expect(INACTIVE_BADGE()).not.toBeNull();
		expect(button(tc("reactivate.action"))).toBeTruthy();
		expect(button(tc("inactivate.action"))).toBeNull();
	});
});

// ------------------------------------------------------------ protected value

describe("Protected value", () => {
	it("AC-0002-23 masks a sensitive custom value until Mostrar is pressed", async () => {
		const hobby = field({ label: "Hobby", type: "text", sensitive: true });
		await openView({ current: client({ values: { [hobby.id]: "Pintura" } }) }, [
			hobby,
		]);

		expect(document.body.textContent).toContain(MASK);
		expect(screen.queryByText("Pintura")).toBeNull();

		fireEvent.click(
			screen.getByRole("button", { name: `${tc("view.reveal")} Hobby` }),
		);

		expect(await screen.findByText("Pintura")).toBeTruthy();
	});
});

// ------------------------------------------------------------------ way back

describe("Way back", () => {
	it("AC-0017-03 links Voltar, in the header, to the client list, with no breadcrumb", async () => {
		await openView({ current: client() });

		const back = within(pageHeader()).getByRole("link", {
			name: tc("form.back"),
		});

		expect(back.getAttribute("href")).toBe(`/orgs/${TENANT}/clients`);
		expect(screen.queryAllByRole("navigation")).toHaveLength(0);
	});
});

// SPEC-0020: the client dialogs on the shared frame (SPEC-0004 §4.4, §4.5).
describe("SPEC-0020 the client dialogs", () => {
	const dialogGone = () =>
		waitFor(() =>
			expect(screen.queryByRole("dialog", { hidden: true })).toBeNull(),
		);
	const pressEscape = () =>
		fireEvent.keyDown(document.activeElement ?? document.body, {
			key: "Escape",
			code: "Escape",
		});
	function pressBackdrop() {
		const backdrop = document.querySelector<HTMLElement>(".bg-blanket");
		if (!backdrop) throw new Error("no backdrop in the page");
		press(backdrop);
	}

	/** The "Inativar" dialog, opened and not yet confirmed. */
	async function openInactivate() {
		press(screen.getByRole("button", { name: tc("inactivate.action") }));
		return screen.findByRole("dialog");
	}

	const OPENERS = {
		delete: async () => {
			await openView({ current: client() });
			return (await openDeleteDialog()).dialog;
		},
		inactivate: async () => {
			await openView({ current: client() });
			return openInactivate();
		},
	} as const;
	const KINDS = Object.keys(OPENERS) as (keyof typeof OPENERS)[];

	it.each(
		KINDS,
	)("AC-0020-10 the %s dialog uses the shared frame at its width", async (kind) => {
		const dialog = await OPENERS[kind]();

		expect(document.querySelector(".bg-blanket")).toBeTruthy();
		expect(
			within(dialog).getByRole("button", { name: "Fechar Esc" }),
		).toBeTruthy();
	});

	it.each(KINDS)("AC-0020-29 Escape closes the %s dialog", async (kind) => {
		await OPENERS[kind]();

		pressEscape();

		await dialogGone();
	});

	it.each(
		KINDS,
	)("AC-0020-30 a backdrop press closes the %s dialog", async (kind) => {
		await OPENERS[kind]();

		pressBackdrop();

		await dialogGone();
	});

	it("AC-0020-36 after a delete the list opens without waiting for the exit", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/delete`, { status: 204 });
		const { typed, confirm } = await openDeleteDialog();
		fireEvent.change(typed, { target: { value: "Ana Souza" } });

		press(confirm());

		// at the moment the list is asked for, the dialog is still leaving
		let dialogStillThere = false;
		await waitFor(() => {
			expect(navigatedTo().join(" ")).toMatch(/\/clients(\s|$|")/);
			dialogStillThere =
				screen.queryByRole("dialog", { hidden: true }) !== null;
		});
		expect(dialogStillThere).toBe(true);
		await dialogGone();
	});

	it("AC-0020-38 409 client.has-history closes the delete dialog", async () => {
		const box = { current: client({ hasHistory: false }) };
		await openView(box);
		on("POST", `${clientPath()}/delete`, {
			status: 409,
			body: { error: "client.has-history" },
		});
		const { typed, confirm } = await openDeleteDialog();
		fireEvent.change(typed, { target: { value: "Ana Souza" } });
		box.current = client({ hasHistory: true });

		press(confirm());

		await dialogGone();
	});

	it("AC-0020-39 a failed Inativar keeps the dialog open, with the toast, and it can be dismissed", async () => {
		await openView({ current: client() });
		on("POST", `${clientPath()}/inactivate`, {
			status: 500,
			body: { error: "unexpected" },
		});
		const dialog = await openInactivate();

		press(
			within(dialog).getByRole("button", {
				name: tc("inactivate.confirmButton"),
			}),
		);

		expect(
			await screen.findByText("Não foi possível inativar o cliente."),
		).toBeTruthy();
		await new Promise((resolve) => setTimeout(resolve, 400));
		expect(screen.getByRole("dialog")).toBe(dialog);
		// the person can try again: the confirm button works again
		expect(
			isDisabled(
				within(dialog).getByRole("button", {
					name: tc("inactivate.confirmButton"),
				}),
			),
		).toBe(false);

		pressEscape();

		await dialogGone();
		expect(post("inactivate")).toHaveLength(1);
	});

	it("AC-0020-39 (R11) 409 client.status-unchanged still closes the Inativar dialog and reloads", async () => {
		const box = { current: client() };
		await openView(box);
		on("POST", `${clientPath()}/inactivate`, {
			status: 409,
			body: { error: "client.status-unchanged" },
		});
		box.current = client({ status: "inactive" });
		const dialog = await openInactivate();

		press(
			within(dialog).getByRole("button", {
				name: tc("inactivate.confirmButton"),
			}),
		);

		await dialogGone();
		await waitFor(() => expect(INACTIVE_BADGE()).not.toBeNull());
	});
});
