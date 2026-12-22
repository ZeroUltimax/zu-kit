# ZeroUltimax's Result

A small, type-safe `Result` for TypeScript: either a success or a failure. You always know what you're going to get.

TypeScript tells you what a function returns, but not what it throws. With `Result`, failures are brought forward into the function's signature, alongside the successful return value. TypeScript now knows exactly how your function can end, and so will anyone who calls it.

- You see every way an operation can fail, right there in the type. Even after chaining a bunch of them.
- Types stay narrow, a known success won't drag in failure types.
- Pick your style: plain functions, curried functions or classes.
- Works with arrays, loops, promises and exceptions, so you can add it progressively.

## Install

```bash
npm install zu-res
```

It has no dependencies, comes in both ESM and CommonJS, and supports Node 18 and up. It needs TypeScript 5.0 or later.

## Usage

```typescript
import { andThen, fail, mapElse, type Result, succ } from "zu-res";

function parseAge(input: string): Result<number, "not a number" | "negative"> {
  const age = Number.parseInt(input, 10);
  if (Number.isNaN(age)) return fail("not a number");
  if (age < 0) return fail("negative");
  return succ(age);
}

function checkAdult(age: number): Result<number, "too young"> {
  if (age < 18) return fail("too young");
  return succ(age);
}

function welcome(input: string): string {
  // Result<number, "not a number" | "negative" | "too young">
  const adult = andThen(parseAge(input), checkAdult);

  return mapElse(
    adult,
    (age) => `Welcome! You're ${age}.`,
    (reason) => `Sorry, that's ${reason}.`,
  );
}

welcome("42"); // "Welcome! You're 42."
welcome("12"); // "Sorry, that's too young."
welcome("abc"); // "Sorry, that's not a number."
```

## Pick Your Style

```typescript
// Core: plain functions
import { getOr, map, succ } from "zu-res";

const double = (n: number) => n * 2;

getOr(map(succ(1), double), 0); // 2
```

```typescript
// Functional: curried, prepare first and use later
import { getOr, map, succ } from "zu-res/fn";

const double = map((n: number) => n * 2);
const orZero = getOr(0);

orZero(double(succ(1))); // 2
```

```typescript
// Object-oriented: chain methods
import { Succ } from "zu-res/obj";

const double = (n: number) => n * 2;

new Succ(1).map(double).getOr(0); // 2
```

Each has its own trade-offs. See [Styles](./docs/concepts.md#styles) to help you choose.

## Documentation

- [Concepts](./docs/concepts.md): what a `Result` is, and which style to pick. Start here!
- [Core API](./docs/api-core.md): what every operation does
- [Functional API](./docs/api-fn.md): specifics of the curried versions
- [Object-oriented API](./docs/api-obj.md): specifics of the `Succ` and `Fail` classes
