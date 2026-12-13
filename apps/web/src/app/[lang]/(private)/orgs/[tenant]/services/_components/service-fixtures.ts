import type { ServiceRow } from "./services-table";

// Made-up services for the stories.
const service = (
	id: string,
	name: string,
	durationMinutes: number,
	priceCents: number,
	[formId, formName]: readonly [string, string],
	status: ServiceRow["status"] = "active",
): ServiceRow => ({
	id,
	name,
	durationMinutes,
	priceCents,
	formId,
	formName,
	status,
});

const CONSULTA = ["f1", "Consulta"] as const;
const DEPILACAO = ["f2", "Depilação"] as const;
const ESTETICA = ["f3", "Estética"] as const;

export const SERVICES: readonly ServiceRow[] = [
	service("s1", "Avaliação inicial", 60, 15000, CONSULTA),
	service("s2", "Consulta de retorno", 30, 9000, CONSULTA),
	service("s3", "Depilação a laser", 45, 18000, DEPILACAO),
	service("s4", "Clareamento a laser", 45, 28000, ESTETICA),
	service("s5", "Harmonização facial", 80, 100000, ESTETICA),
	service("s6", "Limpeza de pele", 60, 15000, ESTETICA),
	service("s7", "Microagulhamento", 60, 35000, ESTETICA),
	service("s8", "Peeling", 80, 32000, ESTETICA),
];

export const SERVICE_COUNTS: ReadonlyMap<string, number> = new Map([
	["f1", 2],
	["f2", 1],
	["f3", 5],
]);

export const ARCHIVED_SERVICE = service(
	"s9",
	"Massagem relaxante",
	50,
	16000,
	ESTETICA,
	"inactive",
);

export const LONG_NAME_SERVICE = service(
	"s10",
	"Avaliação corporal completa com bioimpedância, registro fotográfico e plano de cuidados",
	150,
	125000,
	["f4", "Avaliação corporal completa"],
	"inactive",
);
