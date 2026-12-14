import { type ReactNode, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Tag, tagVariants } from "@/components/ui/display/tag";
import preview from "../../../../../../../../.storybook/preview";
import {
	FieldRow,
	FieldRows,
	FieldViewRow,
	FieldViewRows,
} from "./field-rows/field-row";
import { RowInput } from "./field-rows/field-row-controls";
import { RecordHeading } from "./record-header";
import { RecordFormActions, RecordViewActions } from "./record-header-actions";
import {
	RecordPage,
	RecordPageError,
	RecordPageLoading,
	RecordPageMessage,
} from "./record-page";
import { RecordTitleInput } from "./record-title-input";

const meta = preview.meta({
	title: "Records/RecordPage",
	component: RecordPage,
	parameters: { layout: "fullscreen" },
	args: {
		entity: "services",
		back: "/orgs/exemplo/services",
		children: null,
	},
	argTypes: {
		title: { control: false },
		tags: { control: false },
		actions: { control: false },
		children: { control: false },
	},
});

const NARROW = { viewport: { value: "mobile1", isRotated: false } };

const details = {
	title: <RecordHeading>Harmonização facial</RecordHeading>,
	tags: (
		<>
			<a href="#modelo" className={tagVariants({ interactive: true })}>
				Estética
			</a>
			<Tag>Versão 1</Tag>
		</>
	),
	actions: (
		<RecordViewActions
			entity="services"
			inactive={false}
			hasHistory={false}
			editHref="/orgs/exemplo/services/s5/edit"
			onInactivate={fn()}
			onReactivate={fn()}
			onDelete={fn()}
		/>
	),
};

const values = (
	<FieldViewRows>
		<FieldViewRow type="duration" label="Duração">
			1h 20min
		</FieldViewRow>
		<FieldViewRow type="money" label="Preço">
			R$ 1.000,00
		</FieldViewRow>
		<FieldViewRow type="select" label="Região do corpo">
			Rosto
		</FieldViewRow>
		<FieldViewRow type="long_text" label="Cuidados">
			Chegar sem maquiagem. Evitar bebida alcoólica nas 24 horas anteriores.
		</FieldViewRow>
		<FieldViewRow type="yes_no" label="Avaliação">
			Sim
		</FieldViewRow>
	</FieldViewRows>
);

const row = (canvas: HTMLElement, label: string) => {
	const term = within(canvas).getByText(label).closest("dt");
	const value = term?.nextElementSibling;
	if (!term || !value) throw new Error(`no row ${label}`);
	return {
		label: term.getBoundingClientRect(),
		value: value.getBoundingClientRect(),
	};
};

async function expectBeside(canvas: HTMLElement, label: string) {
	const { label: term, value } = row(canvas, label);
	await expect(value.left).toBeGreaterThanOrEqual(term.right);
	await expect(value.top).toBeLessThan(term.bottom);
}

async function expectBelow(canvas: HTMLElement, label: string) {
	const { label: term, value } = row(canvas, label);
	await expect(value.top).toBeGreaterThanOrEqual(term.bottom);
}

export const Details = meta.story({
	name: "AC-0017-25 wide: a value is beside its label, a long text's below",
	args: { ...details, children: values },
	play: async ({ canvasElement }) => {
		await expectBeside(canvasElement, "Duração");
		await expectBelow(canvasElement, "Cuidados");
	},
});

export const DetailsNarrow = meta.story({
	name: "AC-0017-25 narrow: every value is below its label",
	globals: NARROW,
	args: { ...details, children: values },
	play: async ({ canvasElement }) => {
		await expect(window.innerWidth).toBeLessThan(768);
		await expectBelow(canvasElement, "Duração");
		await expectBelow(canvasElement, "Cuidados");
	},
});

// As in the app, the page is inside an element about one screen tall, and the
// document scrolls.
export const DetailsLong = meta.story({
	name: "AC-0017-07 the header, with Editar, stays in view at the last field",
	args: {
		...details,
		children: (
			<FieldViewRows>
				{Array.from({ length: 60 }, (_, index) => `Campo ${index + 1}`).map(
					(label) => (
						<FieldViewRow key={label} type="text" label={label}>
							Valor
						</FieldViewRow>
					),
				)}
			</FieldViewRows>
		),
	},
	decorators: [
		(Story) => (
			<div className="flex h-dvh flex-1 flex-col">
				<div className="h-14 shrink-0 bg-surface-sunken" />
				<div className="flex min-h-0 flex-1">
					<main className="flex flex-1 flex-col items-center">
						<Story />
					</main>
				</div>
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const last = canvas.getByText("Campo 60");
		await expect(last.getBoundingClientRect().top).toBeGreaterThan(
			window.innerHeight,
		);

		last.scrollIntoView({ block: "end", behavior: "instant" });

		await expect(window.scrollY).toBeGreaterThan(0);
		const header = canvas.getByRole("banner").getBoundingClientRect();
		await expect(header.top).toBe(0);
		const edit = canvas
			.getByRole("link", { name: "Editar" })
			.getBoundingClientRect();
		await expect(edit.top).toBeGreaterThanOrEqual(0);
		await expect(edit.bottom).toBeLessThanOrEqual(window.innerHeight);
	},
});

function NewService({ children }: Readonly<{ children?: ReactNode }>) {
	const [name, setName] = useState("");
	const [duration, setDuration] = useState("");
	return (
		<RecordPage
			entity="services"
			back="/orgs/exemplo/services"
			title={
				<RecordTitleInput
					id="name"
					label="Nome do serviço"
					value={name}
					onChange={setName}
				/>
			}
			tags={<Tag>Estética</Tag>}
			unsaved={name !== "" || duration !== ""}
			actions={<RecordFormActions entity="services" onCancel={fn()} />}
		>
			<FieldRows>
				<FieldRow type="duration" label="Duração" required>
					<RowInput
						id="duration"
						placeholder="1h 30"
						value={duration}
						onChange={(event) => setDuration(event.target.value)}
					/>
				</FieldRow>
			</FieldRows>
			{children}
		</RecordPage>
	);
}

export const NewNarrow = meta.story({
	name: "AC-0017-18 narrow: the header has Salvar and the way back, no Cancelar",
	globals: NARROW,
	render: () => <NewService />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(window.innerWidth).toBeLessThan(768);
		await expect(canvas.getByRole("button", { name: "Salvar" })).toBeVisible();
		await expect(canvas.getByRole("link", { name: "Voltar" })).toBeVisible();
		await expect(canvas.getByText("Cancelar")).not.toBeVisible();
	},
});

// The outline of an element, or of the row around an input, which draws it.
const hasOutline = (element: Element) =>
	[element, element.parentElement?.parentElement].some((candidate) => {
		if (!candidate) return false;
		const { outlineStyle, outlineWidth, outlineColor } =
			getComputedStyle(candidate);
		return (
			outlineStyle !== "none" &&
			Number.parseFloat(outlineWidth) > 0 &&
			!/^(transparent|rgba\(.*, 0\))$/.test(outlineColor)
		);
	});

export const TabOrder = meta.story({
	name: "AC-0017-36 Tab goes through the way back, name, Cancelar, Salvar and first field, each with an outline",
	render: () => <NewService />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const order = [
			canvas.getByRole("link", { name: "Voltar" }),
			canvas.getByRole("textbox", { name: "Nome do serviço" }),
			canvas.getByRole("button", { name: "Cancelar" }),
			canvas.getByRole("button", { name: "Salvar" }),
			canvas.getByRole("textbox", { name: /Duração/ }),
		];
		for (const element of order) {
			await userEvent.tab();
			await expect(element).toHaveFocus();
			// the row's outline fades in
			await waitFor(() => expect(element).toSatisfy(hasOutline));
		}
	},
});

export const Loading = meta.story({
	render: () => (
		<RecordPageLoading
			entity="services"
			back="/orgs/exemplo/services"
			label="Carregando cadastro…"
		/>
	),
});

export const LoadError = meta.story({
	render: () => (
		<RecordPageError
			entity="services"
			back="/orgs/exemplo/services"
			message="Não foi possível carregar o cadastro."
			onRetry={fn()}
		/>
	),
});

export const NotFound = meta.story({
	render: () => (
		<RecordPageMessage entity="services" back="/orgs/exemplo/services">
			Cadastro não encontrado.
		</RecordPageMessage>
	),
});
