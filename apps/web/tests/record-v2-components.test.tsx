// The record page components (SPEC-0017), before the pages use them: names,
// messages and values of the field rows, and what the header shows.
import { getMessages } from "@planici/i18n";
import type { Field } from "@planici/schemas";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldInputRow } from "@/app/[lang]/(private)/orgs/[tenant]/_components/records/field-rows/field-input-row";
import {
	RecordHeader,
	RecordHeading,
} from "@/app/[lang]/(private)/orgs/[tenant]/_components/records/record-header";
import {
	RecordFormActions,
	RecordViewActions,
} from "@/app/[lang]/(private)/orgs/[tenant]/_components/records/record-header-actions";

vi.mock("@/i18n/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
	Link: (props: ComponentProps<"a">) => <a {...props} />,
}));
const layout = vi.hoisted(() => ({ current: "wide" as "wide" | "narrow" }));
vi.mock(
	"@/app/[lang]/(private)/orgs/[tenant]/_components/list/use-layout",
	() => ({ useLayout: () => layout.current }),
);

afterEach(() => {
	cleanup();
	layout.current = "wide";
});

const renderApp = (children: ReactNode) =>
	render(
		<NextIntlClientProvider
			locale="pt-BR"
			messages={getMessages("pt-BR")}
			timeZone="America/Sao_Paulo"
		>
			{children}
		</NextIntlClientProvider>,
	);

function inputRow(
	field: Partial<Field>,
	props: Partial<ComponentProps<typeof FieldInputRow>> = {},
) {
	const onChange = vi.fn();
	renderApp(
		<FieldInputRow
			id="campo"
			entity="services"
			field={{
				id: "campo",
				type: "text",
				label: "Campo",
				required: false,
				sensitive: false,
				sensitiveLock: null,
				requiredLock: false,
				helpText: null,
				options: null,
				systemKey: null,
				valueCount: 0,
				...field,
			}}
			value={undefined}
			onChange={onChange}
			{...props}
		/>,
	);
	return onChange;
}

// the text input with this name and this help or error
const described = (name: string, description: string) =>
	screen.getByRole("textbox", { name, description });

describe("FieldInputRow", () => {
	it.each([
		"text",
		"number",
		"email",
		"date",
		"long_text",
	] as const)("names the %s input and reports what is typed", (type) => {
		const onChange = inputRow({ type });
		const value = type === "date" ? "2000-01-31" : "12";
		fireEvent.change(screen.getByLabelText("Campo"), { target: { value } });
		expect(onChange).toHaveBeenCalledExactlyOnceWith(value);
	});

	it("masks a CPF as it is typed", () => {
		const onChange = inputRow({ type: "cpf" });
		fireEvent.change(screen.getByLabelText("Campo"), {
			target: { value: "00000000000" },
		});
		expect(onChange).toHaveBeenCalledWith("000.000.000-00");
	});

	it("describes the input with its help, and with the error instead", () => {
		inputRow({ helpText: "Como aparece no contrato." });
		expect(described("Campo", "Como aparece no contrato.")).toBeTruthy();
		cleanup();
		inputRow(
			{ helpText: "Como aparece no contrato." },
			{ error: "Campo obrigatório." },
		);
		expect(
			described("Campo", "Campo obrigatório.").getAttribute("aria-invalid"),
		).toBe("true");
	});

	it.each([
		["select", "combobox"],
		["yes_no", "switch"],
	] as const)("describes the %s with its error", (type, role) => {
		inputRow({ type, options: [] }, { error: "Campo obrigatório." });
		expect(
			screen.getByRole(role, {
				name: "Campo",
				description: "Campo obrigatório.",
			}),
		).toBeTruthy();
	});

	it("marks a required input, and puts the field's id on it", () => {
		inputRow({ required: true });
		const input = screen.getByRole("textbox", { name: /^Campo/ });
		expect(input.getAttribute("id")).toBe("campo");
		expect(input.getAttribute("aria-required")).toBe("true");
	});

	it("answers yes or no with a click", () => {
		const onChange = inputRow({ type: "yes_no" });
		const answer = screen.getByRole("switch", { name: "Campo" });
		expect(answer.textContent).toContain("Não");
		fireEvent.click(answer);
		expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
	});

	it("names the choice and shows a hint until one is made", () => {
		const options = [{ id: "a", label: "Rosto" }];
		inputRow({ type: "select", options });
		expect(
			screen.getByRole("combobox", { name: "Campo" }).textContent,
		).toContain("Escolher opção");
		cleanup();
		inputRow({ type: "select", options }, { value: "a" });
		expect(
			screen.getByRole("combobox", { name: "Campo" }).textContent,
		).toContain("Rosto");
	});

	it("keeps the rest of an address when one part changes", () => {
		const address = { cep: "00000-000", city: "Cidade Exemplo" };
		const onChange = inputRow(
			{ type: "address" },
			{ value: address, partErrors: { street: "Informe o logradouro." } },
		);
		expect(screen.getByRole("group", { name: "Campo" })).toBeTruthy();
		expect(screen.getByLabelText("CEP").getAttribute("id")).toBe("campo");
		const street = described("Logradouro", "Informe o logradouro.");
		fireEvent.change(street, { target: { value: "Rua Exemplo" } });
		expect(onChange).toHaveBeenCalledWith(
			expect.objectContaining({ ...address, street: "Rua Exemplo" }),
		);
	});
});

describe("RecordHeader", () => {
	it("goes back by a link, or by asking first", () => {
		const { unmount } = renderApp(
			<RecordHeader entity="services" back="/orgs/t/services" />,
		);
		expect(
			screen.getByRole("link", { name: "Voltar" }).getAttribute("href"),
		).toBe("/orgs/t/services");
		unmount();
		const ask = vi.fn();
		renderApp(<RecordHeader entity="services" back={ask} />);
		fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
		expect(ask).toHaveBeenCalledOnce();
	});

	it("announces unsaved changes only while there are any", () => {
		const header = (unsaved: boolean) => (
			<RecordHeader
				entity="services"
				back="/orgs/t/services"
				title={<RecordHeading>Limpeza de pele</RecordHeading>}
				unsaved={unsaved}
			/>
		);
		const { unmount } = renderApp(header(false));
		expect(
			screen.getByRole("heading", { level: 1, name: "Limpeza de pele" }),
		).toBeTruthy();
		expect(screen.getByRole("status").textContent).toBe("");
		unmount();
		renderApp(header(true));
		expect(screen.getByRole("status").textContent).toContain(
			"Alterações não salvas",
		);
	});

	it("submits with Salvar, and cannot be pressed twice while saving", () => {
		const onCancel = vi.fn();
		const { unmount } = renderApp(
			<RecordFormActions entity="services" onCancel={onCancel} />,
		);
		expect(
			screen.getByRole("button", { name: "Salvar" }).getAttribute("type"),
		).toBe("submit");
		fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
		expect(onCancel).toHaveBeenCalledOnce();
		unmount();
		renderApp(
			<RecordFormActions entity="services" saving onCancel={onCancel} />,
		);
		for (const button of screen.getAllByRole("button"))
			expect((button as HTMLButtonElement).disabled).toBe(true);
	});
});

describe("RecordViewActions", () => {
	function actions(
		props: Partial<ComponentProps<typeof RecordViewActions>> = {},
	) {
		const on = {
			onInactivate: vi.fn(),
			onReactivate: vi.fn(),
			onDelete: vi.fn(),
		};
		renderApp(
			<RecordViewActions
				entity="services"
				inactive={false}
				hasHistory={false}
				editHref="/orgs/t/services/s1/edit"
				{...on}
				{...props}
			/>,
		);
		return on;
	}
	const openMenu = () =>
		fireEvent.click(screen.getByRole("button", { name: "Mais ações" }));

	it.each([
		["services", false, "Arquivar", "onInactivate"],
		["services", true, "Reativar", "onReactivate"],
		["clients", false, "Inativar", "onInactivate"],
	] as const)("%s, inactive %s: offers %s", (entity, inactive, label, handler) => {
		const on = actions({ entity, inactive });
		fireEvent.click(screen.getByRole("button", { name: label }));
		expect(on[handler]).toHaveBeenCalledOnce();
	});

	it("moves the status change into the menu on narrow screens", async () => {
		layout.current = "narrow";
		const on = actions();
		expect(screen.queryByRole("button", { name: "Arquivar" })).toBeNull();
		openMenu();
		fireEvent.click(await screen.findByRole("menuitem", { name: "Arquivar" }));
		expect(on.onInactivate).toHaveBeenCalledOnce();
	});

	it("deletes from the menu", async () => {
		const on = actions();
		openMenu();
		fireEvent.click(await screen.findByRole("menuitem", { name: "Excluir" }));
		expect(on.onDelete).toHaveBeenCalledOnce();
	});

	it("a record with history cannot be deleted, and the menu says why", async () => {
		const on = actions({ hasHistory: true });
		openMenu();
		const item = await screen.findByRole("menuitem", {
			name: "Excluir",
			description: /./,
		});
		expect(item.getAttribute("aria-disabled")).toBe("true");
		fireEvent.click(item);
		expect(on.onDelete).not.toHaveBeenCalled();
	});
});
