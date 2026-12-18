import { CACHE_GUIDES } from "./cache";
import { LOAD_BALANCER_GUIDES } from "./load-balancers";
import { RATE_LIMITER_GUIDES } from "./rate-limiters";
import { RENDERING_GUIDES } from "./rendering";
import { RESILIENCE_AND_PIPELINE_GUIDES } from "./resilience-and-pipeline";
import type { LearnGuide } from "./types";

export type { LearnFlowItem, LearnGuide, LearnTable } from "./types";

export const LEARN_GUIDES_BY_PATH: Record<string, LearnGuide> = {
  ...RATE_LIMITER_GUIDES,
  ...LOAD_BALANCER_GUIDES,
  ...CACHE_GUIDES,
  ...RESILIENCE_AND_PIPELINE_GUIDES,
  ...RENDERING_GUIDES,
};
