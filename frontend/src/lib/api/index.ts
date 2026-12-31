import type { UniFixApi } from "./contract";
import { demoApi } from "./demo";
import { liveApi } from "./live";

export const api: UniFixApi = import.meta.env.VITE_API_URL ? liveApi : demoApi;
export const IS_DEMO = api.mode === "demo";

export type * from "./contract";
