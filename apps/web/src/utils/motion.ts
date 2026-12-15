export const durations = {
	instant: 0.1,
	fast: 0.15,
	normal: 0.2,
} as const;

export const springs = {
	snappy: {
		type: "spring",
		visualDuration: durations.fast,
		bounce: 0,
	},
	smooth: {
		type: "spring",
		visualDuration: durations.normal,
		bounce: 0,
	},
	playful: {
		type: "spring",
		visualDuration: durations.normal,
		bounce: 0.15,
	},
} as const;

export const scales = {
	button: {
		hover: 1.02,
		tap: 0.95,
	},
	iconButton: {
		hover: 1.08,
		tap: 0.9,
	},
	card: {
		hover: 1.01,
		tap: 0.98,
	},
} as const;
