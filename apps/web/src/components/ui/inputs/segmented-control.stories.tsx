import { useState } from "react";
import preview from "../../../../.storybook/preview";
import { SegmentedControl } from "./segmented-control";

const STATUS = [
	{ value: "active", label: "Ativos" },
	{ value: "inactive", label: "Arquivados" },
	{ value: "all", label: "Todos" },
];

const meta = preview.meta({
	title: "UI/SegmentedControl",
	component: SegmentedControl,
	tags: ["autodocs"],
	args: {
		label: "Status",
		options: STATUS,
		value: "active",
		onChange: () => undefined,
	},
	render: (args) => {
		const [value, setValue] = useState(args.value);
		return <SegmentedControl {...args} value={value} onChange={setValue} />;
	},
});

export const FirstSelected = meta.story({});

export const LastSelected = meta.story({ args: { value: "all" } });

export const TwoOptions = meta.story({
	args: {
		label: "Visualização",
		value: "day",
		options: [
			{ value: "day", label: "Dia" },
			{ value: "week", label: "Semana" },
		],
	},
});
