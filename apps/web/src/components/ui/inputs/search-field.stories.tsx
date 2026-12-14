import { useState } from "react";
import preview from "../../../../.storybook/preview";
import { Picker } from "./picker";
import { SearchField } from "./search-field";
import { SegmentedControl } from "./segmented-control";

const meta = preview.meta({
	title: "UI/SearchField",
	component: SearchField,
	tags: ["autodocs"],
	args: { label: "Buscar por nome", value: "", onChange: () => undefined },
	render: (args) => {
		const [value, setValue] = useState(args.value);
		return <SearchField {...args} value={value} onChange={setValue} />;
	},
});

export const Empty = meta.story({});

export const WithText = meta.story({ args: { value: "Limpeza de pele" } });

// With the filters of a list, as on the services page.
export const InToolbar = meta.story({
	render: () => {
		const [search, setSearch] = useState("");
		const [status, setStatus] = useState("active");
		const [form, setForm] = useState("all");
		const [sort, setSort] = useState("form");
		return (
			<div className="flex flex-wrap items-center gap-3 lg:flex-nowrap">
				<SearchField
					label="Buscar por nome"
					value={search}
					onChange={setSearch}
				/>
				<SegmentedControl
					label="Status"
					value={status}
					onChange={setStatus}
					options={[
						{ value: "active", label: "Ativos" },
						{ value: "inactive", label: "Arquivados" },
						{ value: "all", label: "Todos" },
					]}
				/>
				<div className="w-52 shrink-0">
					<Picker
						label="Modelo"
						value={form}
						onChange={setForm}
						options={[
							{ value: "all", label: "Todos os modelos" },
							{ value: "estetica", label: "Estética" },
						]}
					/>
				</div>
				<div className="w-52 shrink-0">
					<Picker
						label="Ordenar por"
						value={sort}
						onChange={setSort}
						options={[
							{ value: "form", label: "Por modelo" },
							{ value: "name", label: "Nome (A–Z)" },
						]}
					/>
				</div>
			</div>
		);
	},
});
