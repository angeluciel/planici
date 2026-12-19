"use client";

import { createContext, use } from "react";

// Where "Voltar ao app" leads: the last organization opened, or the list (§4.1 step 4).
export const BackToAppContext = createContext<string>("/orgs");

export function useBackToApp(): string {
	return use(BackToAppContext);
}
