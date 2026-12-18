import { AxiosError } from "axios";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { authClient } from "@/lib/api/client";
import preview from "../../../../../../.storybook/preview";
import ResetPasswordForm from "./reset-password-form";

// SPEC-0012 §8, "Nova senha".

/** Answers the form's request in place of the web app. */
function answer(status: number, error?: string) {
	return () => {
		const previous = authClient.defaults.adapter;
		authClient.defaults.adapter = async (config) => {
			const response = {
				status,
				statusText: "",
				headers: {},
				config,
				data: error ? { error } : "",
			};
			if (status === 202 || status === 204) return response;
			throw new AxiosError("refused", undefined, config, null, response);
		};
		return () => {
			authClient.defaults.adapter = previous;
		};
	};
}

/** Waits for the field's hint to finish fading in. */
async function shown(alert: HTMLElement) {
	const hint = alert.querySelector("span");
	if (!hint) throw new Error("hint not found");
	await waitFor(() => expect(getComputedStyle(hint).opacity).toBe("1"));
}

const meta = preview.meta({
	title: "Auth/ResetPasswordForm",
	component: ResetPasswordForm,
	args: { token: "link-token" },
	decorators: [
		(Story) => (
			<div className="max-w-lg">
				<Story />
			</div>
		),
	],
});

async function submit(
	canvasElement: HTMLElement,
	password: string,
	confirmation = password,
) {
	const canvas = within(canvasElement);
	const [first, second] = canvasElement.querySelectorAll("input");
	if (!first || !second) throw new Error("password fields not found");
	await userEvent.type(first, password);
	await userEvent.type(second, confirmation);
	await userEvent.keyboard("{Enter}");
	return canvas;
}

export const Ready = meta.story();

export const InvalidInput = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "abcdefgh");
		await shown(await canvas.findByRole("alert"));
	},
});

export const Mismatch = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "novasenha1!", "outrasenha1!");
		await shown(await canvas.findByRole("alert"));
	},
});

export const Success = meta.story({
	beforeEach: answer(204),
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "novasenha1!");
		await canvas.findByRole("link");
	},
});

export const Expired = meta.story({
	beforeEach: answer(401, "token.expired"),
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "novasenha1!");
		await canvas.findByRole("link");
	},
});

export const Invalid = meta.story({ args: { token: null } });

export const RateLimited = meta.story({
	beforeEach: answer(429, "code.rate-limited"),
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "novasenha1!");
		await canvas.findByText(/Muitas tentativas|Too many attempts/);
	},
});
