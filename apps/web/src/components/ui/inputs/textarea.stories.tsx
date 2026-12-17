import preview from "../../../../.storybook/preview";
import { Textarea } from "./textarea";

const meta = preview.meta({
	title: "UI/Textarea",
	component: Textarea,
	tags: ["autodocs"],
	args: { label: "Observações", placeholder: "Opcional", rows: 3 },
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({});

export const WithError = meta.story({
	args: { status: "error", help: "Revise este campo." },
});

export const Disabled = meta.story({ args: { disabled: true } });
