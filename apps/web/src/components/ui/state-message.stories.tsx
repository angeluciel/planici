import { Plus } from "lucide-react";
import preview from "../../../.storybook/preview";
import { Button } from "./button";
import { StateMessage } from "./state-message";

const meta = preview.meta({
	title: "UI/StateMessage",
	component: StateMessage,
	tags: ["autodocs"],
	argTypes: {
		illustration: { control: false },
		action: { control: false },
	},
	args: { title: "Nenhum serviço cadastrado" },
});

export const Empty = meta.story({
	args: {
		hint: "Cadastre os serviços que você oferece para usá-los na agenda.",
		action: (
			<Button
				variant="primary"
				text="Adicionar serviço"
				leadingIcon={Plus}
				className="w-auto"
			/>
		),
	},
});

export const LoadError = meta.story({
	args: {
		alert: true,
		title: "Não foi possível carregar os serviços",
		hint: "Verifique sua internet e tente de novo.",
		action: (
			<Button variant="primary" text="Tentar novamente" className="w-auto" />
		),
	},
});

export const TitleOnly = meta.story({
	args: { title: "Nenhum serviço com este filtro" },
});
