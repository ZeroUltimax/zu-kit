# Result API - Core

## Creating Results

When coding with results, think of `succ` as your `return`, and `fail` as your `throw`. The difference is that the result you have is just another value. You can return it or manipulate it however you need.

While you could manually create `Success` and `Failure` objects, it’s best to use the provided factory functions. Not only will this keep your code consistent, but it also lets the `zu-res` library evolve without breaking your usage.

### Creating a Success Result

When your operation succeeds, use the `succ(s: S): Success` function to wrap the value in a `Success` type.

```typescript
function multiply(a: number, b: number): Success<number> {
  return succ(a * b);
}
```

### Creating a Failure Result

If your operation fails, use the `fail(f: F): Failure` function to wrap the error value in a `Failure` type.

```typescript
function dislike(a: number): Failure<string> {
  return fail(`I don't like the number ${a}`);
}
```

## Checking Result Types

To determine whether a `Result` is a `Success` or a `Failure`, use the provided type guard functions:

- `isSucc(r: Result): r is Success` returns `true` if the result is a success.
- `isFail(r: Result): r is Failure` returns `true` if the result is a failure.

These type guards create an explicit type assertion, allowing TypeScript to precisely infer whether the result is a success or a failure.

```typescript
function handleResult<S, F>(r: Result<S, F>): void {
  if (isSucc(r)) {
    // r is now typed as Success<S>
    console.log("Success:", get(r));
  } else if (isFail(r)) {
    // r is now typed as Failure<F>
    console.log("Failure:", getFail(r));
  }
}
```

## Accessing Values from Results

Use the functions below instead of reading the properties of a `Success` or `Failure` yourself. The exact properties are an implementation detail, and they might change (it already did once). 

### Extracting Values from Known Results

If you already know you have a `Success` or `Failure` (for example, after using a type guard), use:

- `get(s: Success): S` to extract the success value.
- `getFail(f: Failure): F` to extract the failure value.

```typescript
const success = succ(42);
const failure = fail("Some Error");

get(success); // 42
get(failure); // TypeScript Error: Cannot get value from a Failure Result

getFail(success); // TypeScript Error: Cannot get failure value from a Success Result
getFail(failure); // "Some Error"
```

If you are certain a `Result` is a `Success` or `Failure`, but TypeScript cannot infer it, use:

- `getChecked(s: Result<S, unknown>): S` for a success value.
- `getFailChecked(f: Result<unknown, F>): F` for a failure value.

> These functions will throw a runtime error if the `Result` is not of the expected type. Use them only when you are sure.

```typescript
const success = succ(42);
const failure = fail("Some Error");

getChecked(success); // 42
getChecked(failure); // Throws TypeError at runtime

getFailChecked(success); // Throws TypeError at runtime
getFailChecked(failure); // "Some Error"
```

### Providing Default Values

If you want to get the success value, or provide a fallback in case of failure, use:

- `getOr(r: Result, def: DS): S | DS` to use a constant default value.
- `getElse(r: Result, defFn: (f: F) => DS): S | DS` to use a function that derives the default value from the failure.

```typescript
const success = succ(42);
const failure = fail("Some Error");

getOr(success, 99); // 42
getOr(failure, 99); // 99

getElse(success, (f: string) => f.length); // 42
getElse(failure, (f: string) => f.length); // 10 ( "Some Error".length )
```

## Transforming Result Values

Results don't need to be unpacked to be used. You can work through transformations instead, which helps decouple your workflow from the handling of success and failure cases.

### Transforming Success Values

Often, you want to modify the value inside a successful result without touching failures. The `map(r: Result, proj: (s: S) => T): Result<T, F>` function lets you do exactly that, applying a transformation only if the result is a success.

- If the result is a `Success`, this applies the function `proj` to the success value and returns a new `Result` with the transformed value.
- If the result is a `Failure`, it is returned unchanged.

### Transforming Failure Values

Sometimes, you want to handle or reformat errors without affecting successful results. The `mapFail(r: Result, projFail: (f: F) => G): Result<S, G>` function allows you to transform the failure value only when the result is a failure, leaving successes untouched.

- If the result is a `Failure`, this applies the function `projFail` to the failure value and returns a new `Result` with the transformed error.
- If the result is a `Success`, it is returned unchanged.

```typescript
const success = succ(42);
const failure = fail("Some Error");

const addOne = (x: number) => x + 1;
const lowerCase = (s: string) => s.toLowerCase();

map(success, addOne); // Success(43)
map(failure, addOne); // Failure("Some Error")

mapFail(success, lowerCase); // Success(42)
mapFail(failure, lowerCase); // Failure("some error")
```

### Transforming and Extracting Values

Sometimes, you want to transform a result and immediately extract a plain value rather than getting back another `Result`.
This typically comes up at the end of a chain, once you're done with results and need something concrete to work with.

If you want to provide a simple default value in case of failure, use `mapOr(r: Result, proj: (s: S) => T, def: U): T | U`.

- If the result is a `Success`, it returns the transformed value.
- If it’s a `Failure`, it returns the provided default.

If you want to derive a value from the failure in case of an error, use `mapElse(r: Result, proj: (s: S) => T, projFail: (f: F) => G): T | G` .

- If the result is a `Success`, it returns the transformed value.
- If it’s a `Failure`, it calls `projFail` to produce a value from the error.

```typescript
const success = succ(42);
const failure = fail("Some Error");

const addOne = (x: number) => x + 1;
const getLength = (s: string) => s.length;

mapOr(success, addOne, 99); // 43
mapOr(failure, addOne, 99); // 99

mapElse(success, addOne, getLength); // 43
mapElse(failure, addOne, getLength); // 10
```

## Composing and Chaining Result Operations

Operations that can fail often come in groups. Once you start using `Result`s, you'll want to combine them. And, when one operation depends on the outcome of another, you can chain them.

### Combining Results

Reach for the combiners when you have two results that don't depend on each other, and you want to combine them into a single logical conclusion.

> When you need the values of all the results, you'll want to use [`all`](#working-with-arrays-of-results) instead.

If you want a success only when both operations succeed, use `and(a: Result, b: Result): Result`.

- If both `a` and `b` are successes, it will return the second success `b`.
- Otherwise, it will return the first failure of the two.

If you want a success as long as at least one operation succeeds, use `or(a: Result, b: Result): Result`.

- If both `a` and `b` are failures, it will return the last failure `b`.
- Otherwise, it will return the first success of the two.

```typescript
const success42 = succ(42);
const success99 = succ(99);

const failureA = fail("Error A");
const failureB = fail("Error B");

and(success42, success99); // Success(99)
and(failureA, success99); // Failure("Error A")
and(success42, failureB); // Failure("Error B")
and(failureA, failureB); // Failure("Error A")

or(success42, success99); // Success(42)
or(failureA, success99); // Success(99)
or(success42, failureB); // Success(42)
or(failureA, failureB); // Failure("Error B")
```

### Chaining Dependent Result Operations

When you have a sequence of operations where each step depends on the previous one succeeding, you can chain them without manual checks.

If you want to continue operating on the success value, use the `andThen(r: Result<S, F>, fn: (s: S) => Result<T, G>): Result<T, F | G>` function.

- If the result is a `Success`, it will invoke `fn` with the success value and return the resulting `Result`.
- If the result is a `Failure`, it will return the failure unchanged.

If you want to provide an alternative operation in case of failure, use the `orElse(r: Result<S, F>, fn: (f: F) => Result<T, G>): Result<S | T, G>` function.

- If the result is a `Success`, it will return the success unchanged.
- If the result is a `Failure`, it will invoke `fn` with the failure value and return the resulting `Result`.

> In their raw form, `andThen` and `orElse` look clunky to use, but their utility comes through when used in their functional or object form, when you can chain multiple calls together.
> It lets you write code that flows naturally, without a mess of if-else blocks.

```typescript
function divide(a: number, b: number): Result<number, string> {
  if (b === 0) return fail("Division by zero");
  return succ(a / b);
}

function sqrt(x: number): Result<number, string> {
  if (x < 0) return fail("Square root of negative number");
  return succ(Math.sqrt(x));
}

function defaultZero(err: string): Success<number> {
  console.log(`Error encountered: ${err}.`);
  return succ(0);
}

andThen(divide(10, 2), sqrt); // Success(√5)
andThen(divide(10, 0), sqrt); // Failure("Division by zero")
andThen(divide(10, -2), sqrt); // Failure("Square root of negative number")

orElse(divide(10, 2), defaultZero); // Success(5)
orElse(divide(10, 0), defaultZero); // Error encountered: Division by zero. => Success(0)
```

### Combining Result Types

It's quite common to have multiple modes of failure in an application, each with its own failure type. It's less common to see this on the success side, but it happens there too.

When combining operations, you don't need to manually track all the possible types. Chaining with `andThen` and `orElse` will automatically track all the ways things can succeed or fail; you end up with a clean union `Result` type.

```typescript
function first(): Result<1, "1"> {
  return succ(1);
}

function second(): Result<2, "2"> {
  return succ(2);
}

// Either one can fail, but only the second one's success gets through
const both: Result<2, "1" | "2"> = andThen(first(), second); // Success(2)

// Either one can succeed, but only the second one's failure gets through
const either: Result<1 | 2, "2"> = orElse(first(), second); // Success(1)
```

> The `andThen` way of coding feels really close to how promises chain with `.then()`, and `orElse` is similar to `.catch()`. I love that you end up knowing the full failure type too, not just the success type.

## Integrating Results with Real-World Code

The `Result` type is designed to fit into real-world code. It integrates neatly with what you already use every day: arrays, loops, promises, and even exceptions. You can add them in gradually, no need to rip and replace everything. Use results when they fit, and they'll naturally become part of your code.

> To be fair, some (me included) would argue that `Result` grows into your codebase like ivy on a wall. That's not exactly wrong, but unlike `Promise`, you're given simple exit points to limit the spread: `getOr`, `mapOr` and family bring you back into plain value land.

### Working with Arrays of Results

When you have an array of results, you’ll often want to combine them into a single result. The `all(results: Result<S, F>[]): Result<S[], F>` function does exactly this.

- If every item is a `Success`, you get a `Success` containing an array of all the values.
- Otherwise, you get the first `Failure` encountered.

> The type of `all` preserves as much information as possible. If you pass an array of known `Success` or `Failure` results, the returned type will reflect that.

```typescript
const success42 = succ(42);
const success99 = succ(99);

const failureA = fail("Error A");
const failureB = fail("Error B");

all([success42, success99]); // Success([42, 99])
all([success42, failureA, success99]); // Failure("Error A")
all([failureA, failureB]); // Failure("Error A")
```

### Using for...of for Conditional Success Handling

The `iter(r: Result<S, F>): Iterable<S>` function lets you work directly with the success value of a result, using a `for...of` loop, without needing to manually check or unpack it first.

- If the result is a `Success`, the loop runs once with the success value.
- If the result is a `Failure`, the loop does not run at all.

> If this feels strange... That's because it is! We're hacking the iterable protocol to transform a for...of loop into a conditional expression. I rarely use this pattern, but it's handy for quick, inline success handling without extra boilerplate.

```typescript
const success42 = succ(42);

const failureA = fail("Error A");

for (const value of iter(success42)) {
  console.log("Success value:", value); // Success value: 42
}

for (const _value of iter(failureA)) {
  console.log("This will not be logged");
}
```

### Integrating Results with Promises

When working with asynchronous code, you will often end up with a result that contains a promise only on success, `Result<Promise<S>, F>`. Usually, you want to "flip" this so you have a `Promise<Result<S, F>>`, allowing you to await the result.

The `awaited(r: Result<Promise<S>, F>): Promise<Result<S, F>>` function handles this inversion for you, leaving you with a `Promise` that you can then await.

- If the result is a `Success`, it will await the promise and return a `Promise<Success>` with the resolved value.
- Otherwise, it will return the failure unchanged, as a `Promise<Failure>`.

> `awaited` flips things around, but it doesn't catch anything. If the promise inside `Success` rejects, the promise you get back rejects too. Only use it when you know the promise won't reject (or are willing to face the consequences).

```typescript
async function doWork(value: number): Promise<number> {
  // Simulate some async work
  return value * value;
}

function attemptWork(value: number): Result<Promise<number>, string> {
  if (value < 0) {
    return fail("Negative value provided");
  }
  return succ(doWork(value));
}

await awaited(attemptWork(5)); // Success(25)
await awaited(attemptWork(-3)); // Failure("Negative value provided");
```

### Converting Results to Exceptions

While the `Result` type is designed to help you avoid exceptions, sometimes you really do need to throw an error if something fails. The `throwing(r: Result<S, F>): S` function bridges the gap between result-based and exception-based error handling:

- If the result is a `Success`, it returns the success value.
- If the result is a `Failure`, it throws the failure value as an exception.

There’s also an async version, `throwingAsync(r: Result<Promise<S>, F>): Promise<S>`, which works the same way but with promises.

> Although the whole point of `Result` is to avoid exceptions, you have to admit that not everyone is going to be on board with that idea.
> Or maybe you're using a library that expects exceptions for error handling, in which case you don't have much choice.
> It could even be that you just want to “unwrap” a result and let failures bubble up as thrown errors. I'm not judging!

```typescript
const success42 = succ(42);
const failureA = fail("Error A");

try {
  const value1 = throwing(success42); // 42
} catch (e) {
  // This block is not run
}

try {
  const _ = throwing(failureA);
} catch (e) {
  const error2 = e; // "Error A"
}
```

### Converting Exception-Based Code to Results

Sometimes you have code that might throw an exception, but you want to work with results instead of try/catch blocks. The `resulting(fn: () => S): Result<S, F>` function lets you wrap any function that might throw, converting it into a `Result`:

- If the function runs without throwing, you get a `Success` with the returned value.
- If the function throws, you get a `Failure` with the thrown error.

If you want to convert an entire function (not just a single call) into a result-returning version, use `resultify(fn: (...args: A) => R): (...args: A) => Result<R, F>`.

> I took this idea from node's `util.promisify` function. It lets you bridge old callback-based code to make it promise-based.
> In the same vein, even though I dream of a future where everyone uses `Result` types, the current reality is that code throws exceptions. `resultify` helps you work with what you've got.

**Be wary!** The failure type is a promise YOU make, not something that can get checked by TypeScript. If we knew what error a function would throw, we wouldn't need this library. That's why the default type is `unknown`; unless you're certain of what gets thrown, stick with it.

On top of that, only sync exceptions get caught. Anything `async` passes right through. Don't use this on async functions, otherwise you'll end up with a `Success` holding a rejected promise.

```typescript
function multiplyThenAdd(a: number, b: number, c: number): number {
  if (a < 0 || b < 0 || c < 0) throw "Negative numbers are not allowed.";
  return a * b + c;
}

resulting(() => multiplyThenAdd(2, 3, 4)); // Success(10)
resulting(() => multiplyThenAdd(-2, 3, 4)); // Failure("Negative numbers are not allowed.")

// `multiplyThenAdd` only throws strings, so it's safe to specify the failure type as `string`
const multiplyThenAddWithResult: (
  a: number,
  b: number,
  c: number
) => Result<number, string> = resultify(multiplyThenAdd);

multiplyThenAddWithResult(5, 6, 7); // Success(37)
multiplyThenAddWithResult(5, -6, 7); // Failure("Negative numbers are not allowed.")
```

## Narrow and Precise Types

The `Result` functions keep their types as narrow as possible. If TypeScript knows you're holding a `Success`, you won't get the types of a `Failure` mixed in.

```typescript
getOr(succ(1), null); // number
getOr(fail("2"), null); // null

// We don't know which one it is, so it could be either
getOr(succ(1) as Result<number, string>, null); // number | null
```
