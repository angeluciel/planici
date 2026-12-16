import preview from "../../../../.storybook/preview";
import { Kbd } from "./kbd";

const meta = preview.meta({
	title: "UI/Kbd",
	component: Kbd,
	tags: ["autodocs"],
	args: { children: "Esc" },
});

export const Word = meta.story({});

export const Letter = meta.story({ args: { children: "K" } });

export const Sign = meta.story({ args: { children: "⌘" } });
