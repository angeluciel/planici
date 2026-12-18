import { AxiosError } from "axios";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { authClient } from "@/lib/api/client";
import preview from "../../../../../../.storybook/preview";
import ForgotPasswordForm from "./forgot-password-form";

// SPEC-0012 §8, "Esqueci minha senha".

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
	title: "Auth/ForgotPasswordForm",
	component: ForgotPasswordForm,
	decorators: [
		(Story) => (
			<div className="max-w-lg">
				<Story />
			</div>
		),
	],
});

async function submit(canvasElement: HTMLElement, address: string) {
	const canvas = within(canvasElement);
	await userEvent.type(canvas.getByRole("textbox"), address);
	await userEvent.keyboard("{Enter}");
	return canvas;
}

export const Ready = meta.story();

export const InvalidEmail = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "ana@");
		await shown(await canvas.findByRole("alert"));
	},
});

export const Sent = meta.story({
	beforeEach: answer(202),
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "ana@example.com");
		await canvas.findByText(/ana@example\.com/);
	},
});

export const RateLimited = meta.story({
	beforeEach: answer(429, "code.rate-limited"),
	play: async ({ canvasElement }) => {
		const canvas = await submit(canvasElement, "ana@example.com");
		await canvas.findByText(/Muitas tentativas|Too many attempts/);
	},
});
