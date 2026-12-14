// Width and height of each file in public/illustrations.
const SIZES = {
	rocket: [210, 206],
	"rocket-crash": [212, 211],
	telescope: [201, 209],
} as const;

// A decorative drawing for an empty or error message. The file is drawn in
// `currentColor` and `--surface`, which `<use>` passes on, so it follows the
// theme; an `<img>` could not.
export function Illustration({ name }: Readonly<{ name: keyof typeof SIZES }>) {
	const [width, height] = SIZES[name];
	return (
		<svg
			aria-hidden="true"
			width={width}
			height={height}
			className="shrink-0 text-icon-brand"
		>
			<use href={`/illustrations/${name}.svg#art`} />
		</svg>
	);
}
