import type { Failure, Success } from "../type.ts";

export function succ<S>(s: S): Success<S> {
  return { s };
}

export function fail<F>(f: F): Failure<F> {
  return { f };
}
