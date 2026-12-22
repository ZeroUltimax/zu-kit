import { IterOnce } from "../core/transmute/iter.ts";
import type { Success } from "../type.ts";
import type { Fail } from "./fail.ts";
import type { Res } from "./type.ts";

export class Succ<S> implements Success<S> {
  public readonly s: S;

  constructor(succ: S) {
    this.s = succ;
  }

  // Guards
  public isSucc(): this is Succ<S> {
    return true;
  }
  public isFail(): this is Fail<never> {
    return false;
  }

  // Getters
  public get(): S {
    return this.s;
  }
  public getChecked(): S {
    return this.s;
  }
  public getFailChecked(): never {
    throw new TypeError("this is Success, expected Failure");
  }
  public getOr(_def: unknown): S {
    return this.s;
  }
  public getElse(_defFn: (f: never) => unknown): S {
    return this.s;
  }

  // Maps
  // `mapOr` and `mapElse` need the same type parameters as in Fail, otherwise they can't be called on a Res
  public map<T>(proj: (s: S) => T): Succ<T> {
    return new Succ(proj(this.s));
  }
  public mapFail(_: unknown): this {
    return this;
  }
  public mapOr<T, U>(proj: (s: S) => T, _def: U): T {
    return proj(this.s);
  }
  public mapElse<T, G>(proj: (s: S) => T, _projFail: (f: never) => G): T {
    return proj(this.s);
  }

  // Combiners
  public and<B extends Res<unknown, unknown>>(b: B): B {
    return b;
  }
  public or(_: unknown): this {
    return this;
  }
  public andThen<B extends Res<unknown, unknown>>(b: (s: S) => B): B {
    return b(this.s);
  }

  public orElse(_: unknown): this {
    return this;
  }

  // Transmuters
  public [Symbol.iterator](): Iterator<S> {
    return new IterOnce(this.s);
  }
  public awaited(): Promise<Succ<Awaited<S>>> {
    return Promise.resolve(this.s).then((succ) => new Succ(succ));
  }
  public throwing(): S {
    return this.s;
  }
  public throwingAsync(): Promise<Awaited<S>> {
    return Promise.resolve(this.s);
  }
}
