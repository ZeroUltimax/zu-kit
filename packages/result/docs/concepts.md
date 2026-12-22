# Result API - Concepts

Welcome! I created `zu-res` after having to deal with ad-hoc and untyped error handling in TypeScript projects for years. I wanted something useful, type-safe, and ergonomic that could help me write clear and maintainable code.

## Understanding the Result Type

A `Result<S, F>` lets you represent the outcome of an operation: either a success (`Success<S>`) with a value of type `S`, or a failure (`Failure<F>`) with an error of type `F`. Under the hood, it's just a union of the two. This pattern is great for handling errors in a predictable and type-safe way, which is nigh-impossible with traditional exception-based error handling.

### Success Type

A `Success<S>` represents a successful outcome of an operation, containing a value of type `S`.

> If your operation succeeds but doesn’t need to return a value, you can use `null` for the success type `S`.

### Failure Type

A `Failure<F>` represents an outcome where an operation has failed, usually due to an error in an external system or invalid input. This would previously be handled by throwing exceptions. Instead, the failure is captured in a `Failure<F>` object containing an error value of type `F`.

This is where the `Result` pattern shines. Every possible failure type is immediately visible in the function's signature. No digging through sources or docs to find out what it might throw.

```typescript
// Does it throw? What does it throw?
function parseAge(input: string): number;
```

```typescript
// It can fail, and you know exactly how!
function parseAge(input: string): Result<number, "not a number" | "negative">;
```

> The type of your failures isn't limited to `Error` objects. You can create custom error types, return strings, error codes, or any other type that makes sense for your application.

## Styles

The library offers three distinct styles for results, each with its own trade-offs. They do the same job, so pick the one that fits your coding style best.

### Core

Plain functions that take the result as their first argument. It's the simplest style, and serves as the blueprint for the other two. It works well but tends to get wordy.

```typescript
import { getOr, map, succ } from "zu-res";

const double = (n: number) => n * 2;

getOr(map(succ(1), double), 0); // 2
```

See the [core API](api-core.md), which is also the reference for what each operation does.

### Functional

Similar to Core style, but offers curried versions where possible. Describe _what_ to do first, then apply it to results later. This lets you prepare operations ahead of time and reuse them.

```typescript
import { getOr, map, succ } from "zu-res/fn";

const double = map((n: number) => n * 2);
const orZero = getOr(0);

orZero(double(succ(1))); // 2
```

See the [functional-style API](api-fn.md).

### Object-Oriented

Results are instances of the `Succ` and `Fail` classes, and the operations are methods. Long chains read naturally from left to right. Plus, each method already knows which kind of result it's on, so types are more precise and there's nothing to check at runtime. The downside is that it isn't tree-shakeable, so the entire API ends up in your bundle.

```typescript
import { Succ } from "zu-res/obj";

const double = (n: number) => n * 2;

new Succ(1).map(double).getOr(0); // 2
```

See the [object-oriented API](api-obj.md).

### Mixing Styles

Mixing styles is possible, but not recommended. Each style you add brings its own version of the same functions into your bundle.

- Core and Functional style share the same internal format, so you can use them side by side. In fact, all of Functional style is built from the Core style functions.
- Object-oriented style `Succ` and `Fail` instances use the same internal format so they can be used as inputs to Core and Functional style.
    - To go the other way round, use `fromResult` to turn Core or Functional style results into `Succ` or `Fail` instances.

> My personal preference is Functional style; currying is powerful and composable. Plus, it's tree-shakeable, something you don't get with OO style.
