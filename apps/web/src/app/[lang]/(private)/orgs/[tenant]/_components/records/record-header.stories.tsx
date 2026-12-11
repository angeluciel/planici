import { type ComponentProps, useState } from "react";
import { fn } from "storybook/test";
import { Tag, tagVariants } from "@/components/ui/tag";
import preview from "../../../../../../../../.storybook/preview";
import { RecordHeader, RecordHeading } from "./record-header";
import { RecordFormActions, RecordViewActions } from "./record-header-actions";
import { RecordTitleInput } from "./record-title-input";

const meta = preview.meta({
	title: "Records/RecordHeader",
	component: RecordHeader,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	args: { entity: "services", back: "/orgs/exemplo/services" },
	argTypes: {
		title: { control: false },
		tags: { control: false },
		actions: { control: false },
	},
});

function NameInput({
	initial = "",
	...props
}: Readonly<
	{ initial?: string } & Partial<ComponentProps<typeof RecordTitleInput>>
>) {
	const [value, setValue] = useState(initial);
	return (
		<RecordTitleInput
			id="name"
			size="sm"
			label="Nome do serviço"
			value={value}
			onChange={setValue}
			{...props}
		/>
	);
}

const formActions = <RecordFormActions entity="services" onCancel={fn()} />;

const viewActions = (
	props: Partial<ComponentProps<typeof RecordViewActions>> = {},
) => (
	<RecordViewActions
		entity="services"
		inactive={false}
		hasHistory={false}
		editHref="/orgs/exemplo/services/s5/edit"
		onInactivate={fn()}
		onReactivate={fn()}
		onDelete={fn()}
		{...props}
	/>
);

const templateTag = (
	<a href="#modelo" className={tagVariants({ interactive: true })}>
		Estética
	</a>
);

export const NewEmpty = meta.story({
	args: {
		back: fn(),
		title: <NameInput />,
		tags: <Tag>Estética</Tag>,
		unsaved: false,
		actions: formActions,
	},
});

export const EditUnsaved = meta.story({
	args: {
		back: fn(),
		title: <NameInput initial="Drenagem linfática" />,
		tags: (
			<>
				<Tag>Estética</Tag>
				<Tag>Versão 1</Tag>
			</>
		),
		unsaved: true,
		actions: formActions,
	},
});

export const NameError = meta.story({
	args: {
		back: fn(),
		title: <NameInput error="Informe o nome do serviço." />,
		tags: <Tag>Estética</Tag>,
		unsaved: true,
		actions: formActions,
	},
});

export const Saving = meta.story({
	args: {
		back: fn(),
		title: <NameInput initial="Drenagem linfática" disabled />,
		tags: <Tag>Estética</Tag>,
		unsaved: true,
		actions: <RecordFormActions entity="services" saving onCancel={fn()} />,
	},
});

export const Details = meta.story({
	args: {
		title: <RecordHeading>Harmonização facial</RecordHeading>,
		tags: (
			<>
				{templateTag}
				<Tag>Versão 1</Tag>
			</>
		),
		actions: viewActions(),
	},
});

// With history the menu shows "Excluir" disabled, and why.
export const DetailsArchived = meta.story({
	args: {
		title: <RecordHeading>Harmonização facial</RecordHeading>,
		tags: (
			<>
				{templateTag}
				<Tag>Versão 1</Tag>
				<Tag>Arquivado</Tag>
			</>
		),
		actions: viewActions({ inactive: true, hasHistory: true }),
	},
});

export const DetailsArchiving = meta.story({
	args: {
		title: <RecordHeading>Harmonização facial</RecordHeading>,
		tags: templateTag,
		actions: viewActions({ busy: "status" }),
	},
});

export const DetailsClient = meta.story({
	args: {
		entity: "clients",
		title: <RecordHeading>Pessoa Exemplo</RecordHeading>,
		tags: (
			<>
				<a href="#modelo" className={tagVariants({ interactive: true })}>
					Ficha Anamnese
				</a>
				<Tag>Versão 2</Tag>
			</>
		),
		actions: viewActions({ entity: "clients" }),
	},
});

export const LongName = meta.story({
	args: {
		title: (
			<RecordHeading>
				Avaliação corporal completa com bioimpedância, registro fotográfico e
				plano de cuidados
			</RecordHeading>
		),
		tags: (
			<>
				{templateTag}
				<Tag>Versão 12</Tag>
			</>
		),
		actions: viewActions(),
	},
});

// While the page loads, or when it could not load.
export const OnlyBack = meta.story({});
