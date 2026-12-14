"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { listForms } from "@/lib/api/forms";

// Includes archived templates (SPEC-0006 G-1). Menus and filters share the
// existing per-type, per-tenant cache key; failures are not retried (AC-0006-15).
export function useTemplates(type: "client" | "service") {
	const { tenant } = useParams<{ tenant: string }>();
	return useQuery({
		queryKey: ["forms", `${type}-templates`, tenant],
		retry: false,
		queryFn: async () => {
			const result = await listForms({ type, includeArchived: true });
			if (!result.ok) throw new Error(result.error);
			return result.forms.filter((form) => form.type === type);
		},
	});
}
