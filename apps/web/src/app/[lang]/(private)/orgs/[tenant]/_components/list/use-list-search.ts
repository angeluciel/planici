"use client";

import {
	CLIENT_SEARCH_MIN_LENGTH,
	SERVICE_SEARCH_MIN_LENGTH,
} from "@planici/schemas";
import { useEffect, useState } from "react";

const DEBOUNCE_MS = 300;
const MIN_LENGTH = {
	client: CLIENT_SEARCH_MIN_LENGTH,
	service: SERVICE_SEARCH_MIN_LENGTH,
};

const length = (text: string) => [...text].length;

// Shared list search: debounce and trim the query, preserving each domain's
// minimum length and counting Unicode code points rather than UTF-16 units.
export function useListSearch(type: "client" | "service") {
	const [input, setInput] = useState("");
	const [debounced, setDebounced] = useState("");

	useEffect(() => {
		const timer = setTimeout(() => setDebounced(input), DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [input]);

	const minimum = MIN_LENGTH[type];
	const trimmed = debounced.trim();
	const q = length(trimmed) >= minimum ? trimmed : undefined;
	const typed = length(input.trim());

	return {
		input,
		setInput,
		q,
		shortInput: typed > 0 && typed < minimum,
	};
}
