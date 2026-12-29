import type { APIRoute } from "astro";
import { ogResponse } from "#src/lib/og";

export const GET: APIRoute = () => ogResponse(null);
