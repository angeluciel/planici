"use client";

import { useEffect, useState } from "react";

// The current time, again every `everyMs` (the current-time line moves, 4.1 step 4;
// "today" changes at midnight).
export function useNow(everyMs = 30_000): Date {
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const timer = setInterval(() => setNow(new Date()), everyMs);
		return () => clearInterval(timer);
	}, [everyMs]);
	return now;
}
