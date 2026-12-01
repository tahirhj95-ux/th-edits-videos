import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are bundled in public/fonts (OFL licence) so rendering never needs the internet.
export const HEAD = "Anton";
export const BODY = "Inter";

loadFont({ family: HEAD, url: staticFile("fonts/anton-latin-400-normal.woff2"), weight: "400" });
loadFont({ family: BODY, url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: BODY, url: staticFile("fonts/inter-latin-900-normal.woff2"), weight: "900" });
