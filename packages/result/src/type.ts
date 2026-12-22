export interface Success<S> {
  readonly s: S;
}

export interface Failure<F> {
  readonly f: F;
}

export type Result<S, F> = Success<S> | Failure<F>;
