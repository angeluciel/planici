// The services list components (SPEC-0016), before the page uses them: what a
// click, the keyboard's control and the props do.
import { getMessages } from "@planici/i18n";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceDetailsCard } from "@/app/[lang]/(private)/orgs/[tenant]/services/_components/service-details-card";
import {
	type ServiceRow,
	ServicesTable,
} from "@/app/[lang]/(private)/orgs/[tenant]/services/_components/services-table";

const push = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/navigation", () => ({
	useRouter: () => ({ push }),
	Link: ({ href, ...props }: ComponentProps<"a">) => (
		// a click on a link leaves the page: nothing else may happen
		<a href={href} onClick={(event) => event.preventDefault()} {...props} />
	),
}));

afterEach(cleanup);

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

const row = (
	id: string,
	name: string,
	formId: string,
	formName: string,
	status: ServiceRow["status"] = "active",
): ServiceRow => ({
	id,
	name,
	formId,
	formName,
	status,
	durationMinutes: 80,
	priceCents: 100000,
});

const ROWS = [
	row("s1", "Consulta de retorno", "f1", "Consulta"),
	row("s2", "Harmonização facial", "f2", "Estética"),
	row("s3", "Limpeza de pele", "f2", "Estética", "inactive"),
];
const COUNTS = new Map([
	["f1", 7],
	["f2", 2],
]);

function table(props: Partial<ComponentProps<typeof ServicesTable>> = {}) {
	const onSelect = vi.fn();
	renderApp(
		<ServicesTable
			rows={ROWS}
			groupCounts={COUNTS}
			onSelect={onSelect}
			hrefFor={(id) => `/orgs/t/services/${id}`}
			menuFor={(item) => <button type="button">Menu {item.name}</button>}
			{...props}
		/>,
	);
	return onSelect;
}

const nameButton = (name: string) => screen.getByRole("button", { name });
const rowOf = (name: string) =>
	nameButton(name).closest("tr") as HTMLTableRowElement;

describe("ServicesTable", () => {
	it("shows one group row per template, with the count it was given", () => {
		table();
		const groups = screen
			.getAllByRole("rowheader")
			.filter((cell) => cell.getAttribute("scope") === "rowgroup");
		expect(groups.map((cell) => cell.textContent)).toEqual([
			"Consulta 7",
			"Estética 2",
		]);
	});

	it("without counts has no group rows, and shows each row's template", () => {
		table({ groupCounts: undefined });
		expect(screen.getAllByRole("row")).toHaveLength(1 + ROWS.length);
		expect(screen.getAllByText("Estética")).toHaveLength(2);
		expect(screen.getAllByText("Arquivado")).toHaveLength(1);
	});

	it("selects a row clicked anywhere, or by its name", () => {
		const onSelect = table();
		fireEvent.click(rowOf("Limpeza de pele").cells[2] as HTMLElement);
		fireEvent.click(nameButton("Harmonização facial"));
		expect(onSelect.mock.calls).toEqual([["s3"], ["s2"]]);
		expect(push).not.toHaveBeenCalled();
	});

	it("opens the page when the selected row is clicked", () => {
		const onSelect = table({ selectedId: "s2" });
		expect(nameButton("Harmonização facial").getAttribute("aria-pressed")).toBe(
			"true",
		);
		fireEvent.click(nameButton("Harmonização facial"));
		expect(push).toHaveBeenCalledExactlyOnceWith("/orgs/t/services/s2");
		expect(onSelect).not.toHaveBeenCalled();
	});

	it("only the selected row has the page link, which does not also select", () => {
		const onSelect = table({ selectedId: "s2" });
		const link = screen.getByRole("link", { name: "Abrir página" });
		expect(rowOf("Harmonização facial").contains(link)).toBe(true);
		expect(link.getAttribute("href")).toBe("/orgs/t/services/s2");
		fireEvent.click(link);
		expect(push).not.toHaveBeenCalled();
		expect(onSelect).not.toHaveBeenCalled();
	});

	it("a click on the row's menu neither selects nor opens", () => {
		const onSelect = table({ selectedId: "s2" });
		fireEvent.click(nameButton("Menu Limpeza de pele"));
		fireEvent.click(nameButton("Menu Harmonização facial"));
		expect(onSelect).not.toHaveBeenCalled();
		expect(push).not.toHaveBeenCalled();
	});

	it("without selection the name links to the page, and the row opens it", () => {
		table({ onSelect: undefined, selectedId: "s2" });
		const link = screen.getByRole("link", { name: "Harmonização facial" });
		expect(link.getAttribute("href")).toBe("/orgs/t/services/s2");
		expect(screen.queryByRole("link", { name: "Abrir página" })).toBeNull();
		fireEvent.click(link.closest("tr") as HTMLElement);
		expect(push).toHaveBeenCalledExactlyOnceWith("/orgs/t/services/s2");
	});

	it("gives the last row to lastRef", () => {
		const lastRef = vi.fn();
		table({ lastRef });
		expect(lastRef).toHaveBeenCalledExactlyOnceWith(rowOf("Limpeza de pele"));
	});
});

describe("ServiceDetailsCard", () => {
	function card(customFieldCount: number) {
		const onClose = vi.fn();
		renderApp(
			<ServiceDetailsCard
				service={{
					...(ROWS[2] as ServiceRow),
					formVersion: 3,
					customFieldCount,
				}}
				href="/orgs/t/services/s3"
				editHref="/orgs/t/services/s3/edit"
				menu={null}
				onClose={onClose}
			/>,
		);
		return onClose;
	}

	it("shows the service, its template and where to open and edit it", () => {
		const onClose = card(5);
		const region = screen.getByRole("region", { name: "Limpeza de pele" });
		for (const text of [
			"Estética · Versão 3",
			"Arquivado",
			"1h 20min",
			"Mais 5 campos na página do serviço",
		])
			expect(region.textContent).toContain(text);
		expect(
			screen.getByRole("link", { name: "Abrir página" }).getAttribute("href"),
		).toBe("/orgs/t/services/s3");
		expect(
			screen.getByRole("link", { name: "Editar" }).getAttribute("href"),
		).toBe("/orgs/t/services/s3/edit");
		fireEvent.click(screen.getByRole("button", { name: "Fechar detalhes" }));
		expect(onClose).toHaveBeenCalledOnce();
	});

	it("says nothing about more fields when there are none", () => {
		card(0);
		expect(screen.queryByText(/campo/)).toBeNull();
	});
});
