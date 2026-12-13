import type { ClientRow } from "./clients-table";

// Made-up clients for the stories.
const client = (
	id: string,
	name: string,
	email: string,
	phone: string | null,
	[formId, formName]: readonly [string, string],
	status: ClientRow["status"] = "active",
): ClientRow => ({ id, name, email, phone, formId, formName, status });

const ANAMNESE = ["f1", "Anamnese"] as const;
const CLIENTE = ["f2", "Cliente"] as const;

export const CLIENTS: readonly ClientRow[] = [
	client("c1", "Ana Souza", "ana@example.com", "11987654321", ANAMNESE),
	client("c2", "Bruno Lima", "bruno@example.com", null, CLIENTE),
	client("c3", "Carla Dias", "carla@example.com", "11912345678", ANAMNESE),
	client(
		"c4",
		"Diego Martins",
		"diego.martins@example.com",
		"2133334444",
		CLIENTE,
	),
	client(
		"c5",
		"Lia Prado",
		"lia@example.com",
		"11955556666",
		CLIENTE,
		"inactive",
	),
	client("c6", "Marina Alves", "marina@example.com", "11977778888", ANAMNESE),
];

export const LONG_NAME_CLIENT = client(
	"c7",
	"Maria Eduarda Fernandes de Albuquerque Cavalcanti Rodrigues",
	"maria.eduarda.fernandes.albuquerque@example.com",
	"81999990000",
	["f3", "Avaliação corporal completa"],
	"inactive",
);
