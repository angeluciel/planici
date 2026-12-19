import type { Profile } from "@planici/schemas";
import { AxiosError } from "axios";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { sessionClient } from "@/lib/api/client";
import { ProfileProvider } from "@/lib/profile";
import { seedProfile } from "@/lib/profile/seed";
import preview from "../../../../../../.storybook/preview";
import AccountPage from "../account/page";
import ProfileLayout from "../layout";
import ProfilePage from "../page";

// SPEC-0011 AC-0011-74 and AC-0011-80: what needs a real browser, the sizes. The
// rest of the profile is in tests/profile-*.test.tsx.

const ANA: Profile = {
	id: "6f1c1e0e-3f5e-4a53-9a7c-0d6f7a1b2c3d",
	email: "ana@example.com",
	name: "Ana",
	surname: "Souza",
	slug: "ana-souza",
	displayName: "Ana Souza",
	avatarUrl: null,
	emailVerified: true,
	hasPassword: true,
	createdAt: "2026-12-16T11:00:00.000Z",
	preferences: { language: null, theme: "system", timeFormat: "auto" },
	phone: null,
	createdCountry: "BR",
};

/** The profile is already known (a sign-in hands it over) and nothing else answers. */
function signedIn() {
	seedProfile(ANA);
	const previous = sessionClient.defaults.adapter;
	sessionClient.defaults.adapter = async (config) => {
		throw new AxiosError("offline", undefined, config, null, {
			status: 404,
			statusText: "",
			headers: {},
			config,
			data: { error: "not-found" },
		});
	};
	return () => {
		sessionClient.defaults.adapter = previous;
	};
}

const meta = preview.meta({
	title: "Profile/Pages",
	component: ProfilePage,
	decorators: [
		(Story) => (
			<ProfileProvider>
				<ProfileLayout>
					<Story />
				</ProfileLayout>
			</ProfileProvider>
		),
	],
	beforeEach: signedIn,
	parameters: {
		layout: "fullscreen",
		viewport: {
			options: {
				wide: { name: "Wide", styles: { width: "1280px", height: "800px" } },
				phone: { name: "Phone", styles: { width: "375px", height: "800px" } },
			},
		},
	},
	globals: { viewport: { value: "wide", isRotated: false } },
});

const PHONE = { viewport: { value: "phone", isRotated: false } } as const;

const bodyOf = (canvasElement: HTMLElement) =>
	within(canvasElement.ownerDocument.body);

/** Opens the dialog of a row and returns its panel once it is on screen. */
async function openDialog(
	canvasElement: HTMLElement,
	row: string,
	title: string,
) {
	const body = bodyOf(canvasElement);
	const button = await body.findByRole("button", {
		name: new RegExp(`^${row}`),
	});
	await userEvent.click(button);
	const panel = await body.findByRole("dialog", { name: title });
	// the panel and its title finish fading in before anything is measured
	await waitFor(() => {
		for (const part of [
			panel,
			...panel.querySelectorAll<HTMLElement>("h2, h1"),
		]) {
			expect(getComputedStyle(part).opacity).toBe("1");
		}
	});
	return panel;
}

/** Every label, field and button of the panel is inside the screen and the panel does not scroll sideways. */
async function expectFits(panel: HTMLElement) {
	await waitFor(() => {
		expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth);
		for (const part of panel.querySelectorAll<HTMLElement>(
			"label, input, button",
		)) {
			const box = part.getBoundingClientRect();
			expect(box.left).toBeGreaterThanOrEqual(0);
			expect(box.right).toBeLessThanOrEqual(window.innerWidth);
		}
	});
}

const DIALOGS = [
	{ row: "Nome", title: "Editar dados pessoais" },
	{ row: "E-mail", title: "Trocar e-mail" },
] as const;

// ------------------------------------------------------------------ AC-0011-74

export const PersonalDataDialogWide = meta.story({
	name: "AC-0011-74 Editar dados pessoais fits 1280px",
	play: async ({ canvasElement }) => {
		expect(window.innerWidth).toBe(1280);
		const panel = await openDialog(
			canvasElement,
			DIALOGS[0].row,
			DIALOGS[0].title,
		);
		await expectFits(panel);
	},
});

export const EmailDialogWide = meta.story({
	name: "AC-0011-74 Trocar e-mail fits 1280px",
	play: async ({ canvasElement }) => {
		const panel = await openDialog(
			canvasElement,
			DIALOGS[1].row,
			DIALOGS[1].title,
		);
		await expectFits(panel);
	},
});

async function expectSheet(panel: HTMLElement, primary: string) {
	await expectFits(panel);
	const main = within(panel).getByRole("button", { name: primary });
	const cancel = within(panel).getByRole("button", { name: "Cancelar" });
	// the main button sits above "Cancelar", the panel against the bottom edge
	expect(main.getBoundingClientRect().bottom).toBeLessThanOrEqual(
		cancel.getBoundingClientRect().top,
	);
	expect(panel.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(
		window.innerHeight - 1,
	);
}

export const PersonalDataDialogPhone = meta.story({
	name: "AC-0011-74 Editar dados pessoais is a bottom sheet at 375px",
	globals: PHONE,
	render: () => <AccountPage />,
	play: async ({ canvasElement }) => {
		expect(window.innerWidth).toBe(375);
		const panel = await openDialog(
			canvasElement,
			DIALOGS[0].row,
			DIALOGS[0].title,
		);
		await expectSheet(panel, "Salvar");
	},
});

export const EmailDialogPhone = meta.story({
	name: "AC-0011-74 Trocar e-mail is a bottom sheet at 375px",
	globals: PHONE,
	render: () => <AccountPage />,
	play: async ({ canvasElement }) => {
		const panel = await openDialog(
			canvasElement,
			DIALOGS[1].row,
			DIALOGS[1].title,
		);
		await expectSheet(panel, "Enviar código");
	},
});

// ------------------------------------------------------------------ AC-0011-80

export const NavigationWide = meta.story({
	name: "AC-0011-80 navigation at 1280px",
	play: async ({ canvasElement }) => {
		const body = bodyOf(canvasElement);
		const nav = await body.findByRole("navigation", { name: "Perfil" });
		expect(
			within(nav).getByRole("link", { name: "Voltar ao app" }),
		).toBeTruthy();
		expect(
			within(nav)
				.getByRole("link", { name: "Conta" })
				.getAttribute("aria-current"),
		).toBe("page");
		expect(
			within(nav).getByRole("link", { name: "Preferências" }),
		).toBeTruthy();
		expect(
			await body.findByRole("list", { name: "Dados pessoais" }),
		).toBeTruthy();
		expect(body.queryByText("Segurança e acesso")).toBeNull();
	},
});

export const NavigationPhone = meta.story({
	name: "AC-0011-80 navigation at 375px",
	globals: PHONE,
	play: async ({ canvasElement }) => {
		const body = bodyOf(canvasElement);
		expect(await body.findByRole("heading", { name: "Perfil" })).toBeTruthy();
		expect(
			body.getByText("Seus dados de conta, segurança e preferências."),
		).toBeTruthy();
		expect(body.getByRole("link", { name: /^Conta/ })).toBeTruthy();
		expect(body.getByRole("link", { name: /^Preferências/ })).toBeTruthy();
		expect(body.queryByRole("navigation")).toBeNull();
		expect(body.queryByText("Segurança e acesso")).toBeNull();
	},
});
