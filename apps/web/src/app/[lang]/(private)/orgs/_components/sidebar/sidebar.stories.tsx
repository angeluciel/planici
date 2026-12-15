import type { Tenant } from "@planici/schemas";
import type { AxiosAdapter } from "axios";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ConsentProvider } from "@/components/consent/consent-provider";
import { tenantClient } from "@/lib/api/tenants";
import { createConsentRecord, DENY_ALL } from "@/lib/consent";
import preview from "../../../../../../../.storybook/preview";
import { TenantGate } from "../../[tenant]/tenant-gate";
import AppShell from "../shell";

// The real shell, with only the organization request answered here: what is under
// a point depends on the shell's own stacking (SPEC-0021 §11).
const TENANT: Tenant = {
	id: "studio-exemplo-4f9k2m7x1q",
	name: "Studio Exemplo",
	slug: "studio-exemplo",
	status: "active",
	plan: "free",
	role: "owner",
	trialStartedAt: null,
	createdAt: "2026-09-01T12:00:00.000Z",
};

const answerTenant: AxiosAdapter = async (config) => ({
	data: TENANT,
	status: 200,
	statusText: "OK",
	headers: {},
	config,
});

const meta = preview.meta({
	title: "Shell/Sidebar",
	component: AppShell,
	parameters: {
		layout: "fullscreen",
		// The header's organization link fails label-content-name-mismatch on its
		// own (SPEC-0008); these stories are about the sidebar.
		a11y: { context: { exclude: ['a[href$="/orgs"]'] } },
		nextjs: {
			navigation: {
				pathname: `/pt-BR/orgs/${TENANT.id}/clients`,
				segments: [
					["lang", "pt-BR"],
					["tenant", TENANT.id],
				],
			},
		},
		viewport: {
			options: {
				sidebar: {
					name: "Sidebar",
					styles: { width: "1280px", height: "800px" },
				},
			},
		},
	},
	globals: { viewport: { value: "sidebar", isRotated: false } },
	args: { children: <p className="p-4">Página</p> },
	beforeEach: () => {
		const adapter = tenantClient.defaults.adapter;
		tenantClient.defaults.adapter = answerTenant;
		localStorage.removeItem("planici:sidebar-mode");
		return () => {
			tenantClient.defaults.adapter = adapter;
			localStorage.removeItem("planici:sidebar-mode");
		};
	},
	decorators: [
		(Story) => (
			<ConsentProvider initial={createConsentRecord(DENY_ALL)}>
				<TenantGate tenantId={TENANT.id}>
					<Story />
				</TenantGate>
			</ConsentProvider>
		),
	],
});

const ROW = { name: "Controle da barra lateral" };

const findRow = (canvasElement: HTMLElement) =>
	within(canvasElement).findByRole("button", ROW);
// the open menu hides the page behind it from assistive technology
const sidebarOf = (canvasElement: HTMLElement) =>
	within(canvasElement).getByRole("complementary", { hidden: true });
const menuOf = (canvasElement: HTMLElement) =>
	within(canvasElement.ownerDocument.body).queryByRole("menu");

type User = ReturnType<typeof userEvent.setup>;

// `user` is one per story: it remembers where the pointer is, so moving away
// from the sidebar leaves it.
async function openMenu(canvasElement: HTMLElement, user: User) {
	await user.click(await findRow(canvasElement));
	const menu = await within(canvasElement.ownerDocument.body).findByRole(
		"menu",
		ROW,
	);
	await waitFor(() => expect(getComputedStyle(menu).opacity).toBe("1"));
	return menu;
}

export const Open = meta.story({
	name: "AC-0021-01 right of the row, bottoms aligned, inside the window",
	play: async ({ canvasElement }) => {
		const row = await findRow(canvasElement);
		const menu = await openMenu(canvasElement, userEvent.setup());

		// the sidebar is still widening when the menu appears
		await waitFor(() => {
			const rowBox = row.getBoundingClientRect();
			const box = menu.getBoundingClientRect();
			expect(sidebarOf(canvasElement).getBoundingClientRect().width).toBe(208);
			expect(box.left).toBeGreaterThanOrEqual(rowBox.right);
			expect(Math.abs(box.bottom - rowBox.bottom)).toBeLessThanOrEqual(1);
			expect(box.top).toBeGreaterThanOrEqual(0);
			expect(box.right).toBeLessThanOrEqual(window.innerWidth);
			expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
		});
		await expect(
			within(canvasElement.ownerDocument.body).queryByRole("dialog"),
		).toBeNull();
	},
});

export const PressOutside = meta.story({
	name: "AC-0021-23 a press at a navigation entry closes the menu and does not activate the entry",
	play: async ({ canvasElement }) => {
		const entry = await within(canvasElement).findByRole("link", {
			name: "Serviços",
		});
		const activated = fn((event: Event) => event.preventDefault());
		entry.addEventListener("click", activated);
		const hit = () => {
			const box = entry.getBoundingClientRect();
			return document.elementFromPoint(
				box.left + box.width / 2,
				box.top + box.height / 2,
			);
		};
		// with the menu closed, that point is the entry
		await expect(entry.contains(hit())).toBe(true);

		const user = userEvent.setup();
		await openMenu(canvasElement, user);
		const target = hit();
		await expect(entry.contains(target)).toBe(false);
		if (!target) throw new Error("nothing under the navigation entry");
		await user.click(target);

		await waitFor(() => expect(menuOf(canvasElement)).toBeNull());
		await expect(activated).not.toHaveBeenCalled();
	},
});

export const SecondPress = meta.story({
	name: "AC-0021-20 after a second press, with the pointer moved away, the sidebar shows only icons",
	play: async ({ canvasElement }) => {
		const row = await findRow(canvasElement);
		const user = userEvent.setup();
		await openMenu(canvasElement, user);

		await user.click(row);
		await waitFor(() => expect(menuOf(canvasElement)).toBeNull());
		await user.hover(within(canvasElement).getByText("Página"));

		await waitFor(() =>
			expect(sidebarOf(canvasElement).dataset.state).toBe("collapsed"),
		);
	},
});
