import preview from "../../../../.storybook/preview";
import { Tag, tagVariants } from "./tag";

const meta = preview.meta({
	title: "UI/Tag",
	component: Tag,
	tags: ["autodocs"],
	args: { children: "Estética" },
});

export const Default = meta.story({});

export const Several = meta.story({
	render: () => (
		<div className="flex flex-wrap gap-2">
			<Tag>Estética</Tag>
			<Tag>Versão 2</Tag>
			<Tag>Arquivado</Tag>
		</div>
	),
});

// A tag that leads somewhere, such as the template of a record.
export const AsLink = meta.story({
	render: () => (
		<a href="#modelo" className={tagVariants({ interactive: true })}>
			Estética
		</a>
	),
});

export const LongText = meta.story({
	args: { children: "Avaliação corporal completa com registro fotográfico" },
	decorators: [
		(Story) => (
			<div className="w-60">
				<Story />
			</div>
		),
	],
});
