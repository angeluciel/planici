import { z } from "zod";
import { FORM_STATUSES } from "../forms/responses.js";
import { RecordBaseSchema } from "../records/index.js";
import { SERVICE_CURRENCY, SERVICE_STATUSES } from "./requests.js";

// Responses of SPEC-0005 §7. `priceCents` is an integer in centavos with
// `currency` beside it (api-convention.md, Money).

export const ServiceStatusSchema = z.enum(SERVICE_STATUSES);

export const ServiceSchema = RecordBaseSchema.extend({
	id: z.string(),
	name: z.string(),
	durationMinutes: z.number().int(),
	priceCents: z.number().int(),
	currency: z.literal(SERVICE_CURRENCY),
	status: ServiceStatusSchema,
	hasHistory: z.boolean(),
});

export const ServiceSummarySchema = z.object({
	id: z.string(),
	name: z.string(),
	durationMinutes: z.number().int(),
	priceCents: z.number().int(),
	currency: z.literal(SERVICE_CURRENCY),
	formId: z.string(),
	formName: z.string(),
	// SPEC-0016 R5: the template version the service is linked to, and how many
	// of its fields are not service system fields
	formVersion: z.number().int().positive(),
	customFieldCount: z.number().int().nonnegative(),
	status: ServiceStatusSchema,
	// R11: the service's last update time
	updatedAt: z.iso.datetime(),
	// R15: whether the service has linked history
	hasHistory: z.boolean(),
});

// how many services of the whole list have this template (SPEC-0016 R3)
export const ServiceFormCountSchema = z.object({
	formId: z.uuid(),
	count: z.number().int().positive(),
});

export const ServiceListResponseSchema = z.object({
	services: z.array(ServiceSummarySchema),
	nextCursor: z.string().nullable(),
	// R11: matching services, regardless of limit and after
	total: z.number().int().nonnegative(),
	// only when the sort is `form`; a template with no matching service is left out
	formCounts: z.array(ServiceFormCountSchema).optional(),
});

// GET /services/templates: the narrow chips (R14)
export const ServiceTemplateSummarySchema = z.object({
	templates: z.array(
		z.object({
			id: z.string(),
			name: z.string(),
			status: z.enum(FORM_STATUSES),
			activeCount: z.number().int().nonnegative(),
		}),
	),
	archivedCount: z.number().int().nonnegative(),
});

export type ServiceResponse = z.infer<typeof ServiceSchema>;
export type ServiceSummary = z.infer<typeof ServiceSummarySchema>;
export type ServiceFormCount = z.infer<typeof ServiceFormCountSchema>;
export type ServiceListResponse = z.infer<typeof ServiceListResponseSchema>;
export type ServiceTemplateSummary = z.infer<typeof ServiceTemplateSummarySchema>;
