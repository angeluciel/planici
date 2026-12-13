import type { Field, FieldType } from "@planici/schemas";
import { useState } from "react";
import preview from "../../../../../../../../../.storybook/preview";
import { ProtectedValue } from "../protected-value";
import { FieldInputRow } from "./field-input-row";
import {
	FieldRow,
	FieldRows,
	FieldRowsSkeleton,
	FieldViewRow,
	FieldViewRows,
} from "./field-row";
import { RowInput } from "./field-row-controls";

const meta = preview.meta({
	title: "Records/FieldRows",
	component: FieldInputRow,
	decorators: [
		(Story) => (
			<div className="mx-auto w-full max-w-180">
				<Story />
			</div>
		),
	],
});

const field = (
	id: string,
	type: FieldType,
	label: string,
	extra: Partial<Field> = {},
): Field => ({
	id,
	type,
	label,
	required: false,
	sensitive: false,
	sensitiveLock: null,
	requiredLock: false,
	helpText: null,
	options: null,
	systemKey: null,
	valueCount: 0,
	...extra,
});

const REGION = field("region", "select", "Região do corpo", {
	options: [
		{ id: "face", label: "Rosto" },
		{ id: "legs", label: "Pernas" },
	],
});
const SESSIONS = field("sessions", "number", "Sessões recomendadas");
const EVALUATION = field("evaluation", "yes_no", "Precisa de avaliação?");
const CARE = field("care", "long_text", "Cuidados antes da sessão");
const ADDRESS = field("address", "address", "Endereço", { required: true });

function Inputs({
	fields,
	initial = {},
	errors = {},
	disabled,
}: Readonly<{
	fields: readonly Field[];
	initial?: Record<string, unknown>;
	errors?: Record<string, string>;
	disabled?: boolean;
}>) {
	const [values, setValues] = useState(initial);
	return fields.map((item) => (
		<FieldInputRow
			key={item.id}
			id={item.id}
			entity="services"
			field={item}
			value={values[item.id]}
			error={errors[item.id]}
			disabled={disabled}
			onChange={(next) =>
				setValues((current) => ({ ...current, [item.id]: next }))
			}
		/>
	));
}

function SystemInputs({
	duration = "",
	price = "",
	durationError,
}: Readonly<{ duration?: string; price?: string; durationError?: string }>) {
	const [values, setValues] = useState({ duration, price });
	return (
		<>
			<FieldRow type="duration" label="Duração" required error={durationError}>
				<RowInput
					id="duration"
					autoComplete="off"
					placeholder="1h 30"
					value={values.duration}
					aria-required
					onChange={(event) =>
						setValues({ ...values, duration: event.target.value })
					}
				/>
			</FieldRow>
			<FieldRow type="money" label="Preço" required>
				<RowInput
					id="price"
					autoComplete="off"
					inputMode="numeric"
					placeholder="0,00"
					value={values.price}
					aria-required
					onChange={(event) =>
						setValues({ ...values, price: event.target.value })
					}
				/>
			</FieldRow>
		</>
	);
}

export const NewEmpty = meta.story({
	render: () => (
		<FieldRows>
			<SystemInputs />
			<Inputs fields={[REGION, SESSIONS, EVALUATION, CARE]} />
		</FieldRows>
	),
});

export const Edit = meta.story({
	render: () => (
		<FieldRows>
			<SystemInputs duration="1h 20min" price="1.000,00" />
			<Inputs
				fields={[REGION, SESSIONS, EVALUATION, CARE]}
				initial={{
					region: "face",
					sessions: "3",
					evaluation: true,
					care: "Chegar sem maquiagem.\nEvitar sol no dia anterior.",
				}}
			/>
		</FieldRows>
	),
});

export const EveryType = meta.story({
	render: () => (
		<FieldRows>
			<Inputs
				fields={[
					field("name", "full_name", "Nome do responsável"),
					field("email", "email", "E-mail", { required: true }),
					field("phone", "phone", "Telefone", { required: true }),
					field("cpf", "cpf", "CPF"),
					field("birth", "date", "Data de nascimento"),
					field("job", "text", "Profissão", {
						helpText: "Como aparece no contrato.",
					}),
					REGION,
					SESSIONS,
					EVALUATION,
					CARE,
				]}
			/>
		</FieldRows>
	),
});

export const Address = meta.story({
	render: () => (
		<FieldRows>
			<Inputs
				fields={[
					SESSIONS,
					ADDRESS,
					field("notes", "text", "Ponto de referência"),
				]}
				initial={{ address: { cep: "00000-000", city: "Cidade Exemplo" } }}
			/>
		</FieldRows>
	),
});

export const WithErrors = meta.story({
	render: () => (
		<FieldRows>
			<SystemInputs price="180,00" durationError="Informe a duração." />
			<Inputs
				fields={[{ ...REGION, required: true }, SESSIONS, CARE, ADDRESS]}
				initial={{ sessions: "três" }}
				errors={{
					region: "Escolha uma opção.",
					sessions: "Digite um número.",
					care: "Use até 2.000 caracteres.",
					address: "Preencha o endereço completo.",
				}}
			/>
		</FieldRows>
	),
});

// While the form is saving.
export const Disabled = meta.story({
	render: () => (
		<FieldRows>
			<Inputs
				disabled
				fields={[REGION, SESSIONS, EVALUATION, CARE]}
				initial={{ region: "face", sessions: "3" }}
			/>
		</FieldRows>
	),
});

export const Details = meta.story({
	render: () => (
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
			<FieldViewRow type="number" label="Sessões recomendadas">
				—
			</FieldViewRow>
			<FieldViewRow type="yes_no" label="Precisa de avaliação?">
				Sim
			</FieldViewRow>
			<FieldViewRow type="long_text" label="Cuidados antes da sessão">
				{"Chegar sem maquiagem.\nEvitar sol no dia anterior."}
			</FieldViewRow>
			<FieldViewRow type="long_text" label="Cuidados depois da sessão">
				Usar protetor solar.
			</FieldViewRow>
		</FieldViewRows>
	),
});

// A protected value, hidden until asked for, and a required field left empty.
export const DetailsClient = meta.story({
	render: () => (
		<FieldViewRows>
			<FieldViewRow type="email" label="E-mail">
				email@exemplo.com
			</FieldViewRow>
			<FieldViewRow type="cpf" label="CPF">
				<ProtectedValue entity="clients" label="CPF" value="000.000.000-00" />
			</FieldViewRow>
			<FieldViewRow type="text" label="Profissão">
				<span>—</span>
				<span className="rounded-sm bg-background-status-warning-subtler px-2 font-body-sm text-text-status-warning-bolder">
					Preenchimento pendente
				</span>
			</FieldViewRow>
			<FieldViewRow type="address" label="Endereço">
				{"Rua Exemplo, 100\nBairro Exemplo, Cidade Exemplo - SP\n00000-000"}
			</FieldViewRow>
		</FieldViewRows>
	),
});

export const Loading = meta.story({
	render: () => <FieldRowsSkeleton label="Carregando o serviço" />,
});
