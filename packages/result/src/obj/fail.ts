import { IterNever } from "../core/transmute/iter.ts";
import type { Failure } from "../type.ts";
import type { Succ } from "./succ.ts";
import type { Res } from "./type.ts";

export class Fail<F> implements Failure<F> {
  public readonly f: F;

  constructor(fail: F) {
    this.f = fail;
  }

  // Guards
  public isSucc(): this is Succ<never> {
    return false;
  }
  public isFail(): this is Fail<F> {
    return true;
  }

  // Getters
  public getFail(): F {
    return this.f;
  }
  public getChecked(): never {
    throw new TypeError("this is Failure, expected Success");
  }
  public getFailChecked(): F {
    return this.f;
  }
  public getOr<DS>(def: DS): DS {
    return def;
  }
  public getElse<DS>(defFn: (f: F) => DS): DS {
    return defFn(this.f);
  }

  // Maps
  // `mapOr` and `mapElse` need the same type parameters as in Succ, otherwise they can't be called on a Res
  public map(_: unknown): this {
    return this;
  }
  public mapFail<G>(proj: (f: F) => G): Fail<G> {
    return new Fail(proj(this.f));
  }
  public mapOr<T, U>(_proj: (s: never) => T, def: U): U {
    return def;
  }
  public mapElse<T, G>(_proj: (s: never) => T, projFail: (f: F) => G): G {
    return projFail(this.f);
  }

  // Combiners
  public and(_: unknown): this {
    return this;
  }
  public or<B extends Res<unknown, unknown>>(b: B): B {
    return b;
  }
  public andThen(_: unknown): this {
    return this;
  }
  public orElse<B extends Res<unknown, unknown>>(b: (f: F) => B): B {
    return b(this.f);
  }

  // Transmuters
  public [Symbol.iterator](): Iterator<never> {
    return new IterNever();
  }
  public awaited(): Promise<this> {
    return Promise.resolve(this);
  }
  public throwing(): never {
    throw this.f;
  }
  public throwingAsync(): Promise<never> {
    return Promise.reject(this.f);
  }
}
