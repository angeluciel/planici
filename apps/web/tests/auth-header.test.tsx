// SPEC-0013 AC-0013-20: on the document pages the header's back control is
// hidden when the tab has no earlier page to return to (a tab opened from the
// registration acceptance step), and shown otherwise. Without the
// `hideWithoutHistory` prop (login, registration) the control is unchanged.
// The `lg:hidden` rule (control shown only at phone widths) is CSS, not tested here.
import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Header from "@/app/[lang]/(auth)/_components/auth-header";
import { renderInLocale } from "./legal-harness";

vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);

function setHistoryLength(length: number) {
	Object.defineProperty(window.history, "length", {
		configurable: true,
		get: () => length,
	});
}

afterEach(() => {
	cleanup();
	Reflect.deleteProperty(window.history, "length");
});

const BACK = "Voltar";

describe("auth header back control", () => {
	it("AC-0013-20 hides the back control in a tab with no earlier page and shows it otherwise", async () => {
		setHistoryLength(1);
		const first = renderInLocale("pt-BR", <Header hideWithoutHistory />);
		await act(async () => undefined);
		expect(screen.queryByRole("button", { name: BACK })).toBeNull();
		first.unmount();

		setHistoryLength(2);
		renderInLocale("pt-BR", <Header hideWithoutHistory />);
		expect(await screen.findByRole("button", { name: BACK })).toBeTruthy();
	});

	it("AC-0013-20 leaves the back control unchanged without the prop", () => {
		setHistoryLength(1);
		renderInLocale("pt-BR", <Header />);

		expect(screen.getByRole("button", { name: BACK })).toBeTruthy();
	});
});
