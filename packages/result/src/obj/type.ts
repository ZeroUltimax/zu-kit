import type { Fail } from "./fail.ts";
import type { Succ } from "./succ.ts";

export type Res<S, F> = Succ<S> | Fail<F>;
