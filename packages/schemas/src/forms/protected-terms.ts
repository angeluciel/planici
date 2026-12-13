import { textKey } from "./text-key.js";

// SPEC-0002 §3.4, verbatim: each plural right after its singular (v1.43). Single source for web and api. It changes only by amending the spec.
export const PROTECTED_TERMS = [
	// documents
	"cpf",
	"cpfs",
	"rg",
	"rgs",
	"cnh",
	"cnhs",
	"cns",
	"cartão sus",
	"cartões sus",
	"passaporte",
	"passaportes",
	"pis",
	"nis",
	"título de eleitor",
	"títulos de eleitor",
	"documento",
	"documentos",
	// contact and location
	"endereço",
	"endereços",
	"cep",
	"ceps",
	"telefone",
	"telefones",
	"celular",
	"celulares",
	"whatsapp",
	"whatsapps",
	"e-mail",
	"e-mails",
	"email",
	"emails",
	// identity
	"nascimento",
	"nascimentos",
	"sexo",
	"sexos",
	"gênero",
	"gêneros",
	"raça",
	"raças",
	"cor",
	"cores",
	"etnia",
	"etnias",
	"nome da mãe",
	"nome das mães",
	"nomes das mães",
	"filiação",
	"filiações",
	// health (art. 5 II)
	"saúde",
	"diagnóstico",
	"diagnósticos",
	"doença",
	"doenças",
	"cid",
	"cids",
	"medicamento",
	"medicamentos",
	"medicação",
	"medicações",
	"remédio",
	"remédios",
	"alergia",
	"alergias",
	"sintoma",
	"sintomas",
	"queixa",
	"queixas",
	"anamnese",
	"anamneses",
	"prontuário",
	"prontuários",
	"histórico médico",
	"históricos médicos",
	"cirurgia",
	"cirurgias",
	"gestação",
	"gestações",
	"gravidez",
	"gravidezes",
	"deficiência",
	"deficiências",
	"peso",
	"pesos",
	"altura",
	"alturas",
	"pressão",
	"pressões",
	"exame",
	"exames",
	"tratamento",
	"tratamentos",
	// other art. 11 data
	"religião",
	"religiões",
	"crença",
	"crenças",
	"orientação sexual",
	"orientações sexuais",
	"sindicato",
	"sindicatos",
	"partido",
	"partidos",
	"opinião política",
	"opiniões políticas",
	"biometria",
	"biometrias",
	"genético",
	"genéticos",
	// English UI equivalents
	"ssn",
	"ssns",
	"passport",
	"passports",
	"address",
	"addresses",
	"phone",
	"phones",
	"birth",
	"births",
	"gender",
	"genders",
	"health",
	"diagnosis",
	"diagnoses",
	"medication",
	"medications",
	"allergy",
	"allergies",
	"symptom",
	"symptoms",
	"religion",
	"religions",
] as const;

// SPEC-0002 §3.1: types marked "always" and types marked "label check"
export const ALWAYS_PROTECTED_TYPES = ["email", "phone", "cpf", "full_name", "address"] as const;
export const LABEL_CHECK_TYPES = ["text", "long_text", "number", "date", "yes_no", "select"] as const;

export type ProtectionLock = "type" | "label";

const TERM_KEYS = PROTECTED_TERMS.map(textKey);

const isLetterOrDigit = (char: string | undefined): boolean => char !== undefined && /[\p{L}\p{N}]/u.test(char);

/**
 * True when the label contains a protected term as a whole word or phrase: both sides go through
 * `textKey`, and the match must be bounded by the start or end of the label or by a character that
 * is not a letter or digit. "PESO (kg)" matches "peso"; "Receptor" does not match "cep".
 */
export function labelHasProtectedTerm(label: string): boolean {
	const key = textKey(label);
	return TERM_KEYS.some((term) => {
		let from = key.indexOf(term);
		while (from !== -1) {
			const before = key[from - 1];
			const after = key[from + term.length];
			if (!isLetterOrDigit(before) && !isLetterOrDigit(after)) return true;
			from = key.indexOf(term, from + 1);
		}
		return false;
	});
}

/**
 * Why a custom field's protection is locked ON: `"type"` for an always-protected type, `"label"`
 * for a label-check type whose label matches, otherwise `null`. Pass custom fields only: system
 * fields are never locked (R4).
 */
export function protectionLock(type: string, label: string): ProtectionLock | null {
	if ((ALWAYS_PROTECTED_TYPES as readonly string[]).includes(type)) return "type";
	if ((LABEL_CHECK_TYPES as readonly string[]).includes(type) && labelHasProtectedTerm(label)) {
		return "label";
	}
	return null;
}
