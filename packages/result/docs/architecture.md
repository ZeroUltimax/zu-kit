# Architecture Journal

This isn't a reference, you don't need any of it to use the library.

This is where I keep track of why things are the way they are, choices I made, choices I went back on, and the rabbit holes I explored along the way. **Expect some rambling.**

## Errors are values too

This was really the starting principle. When I write "process"-type code, handling errors becomes just as important as making things work the right way. With exceptions, it's just too easy to fire and forget. Instead, I want something explicit and visible.

I'm not saying results are magic and replace exceptions, there's beauty in being able to nope out of a function at any point. Though, when you do that, you still end up having to catch the exception, and when you do, you'll have a hard time getting back the context the error occurred in unless you pack a lot of details in it.

So, from this, the idea is straightforward.
- The functions take a result and give you back a result.
- Treat results like logic operations, they combine and propagate in predictable ways.
- You can dip in and out of results as you need them, no lock-in like Promises.

## Simple functions first

I made some choices for the core implementation that prioritize speed and memory. I think they also enable composition and predictable behavior when combining results.

1. Hidden internal representation: the specific properties on the result objects are not important, the way you use them should be through the provided functions only.
2. Only top-level closed functions: the core functions are written such that they take all arguments up front and do not create closures or curried functions.
3. Immutable in type and in code: there is no question whether the functions change something or not. The types and code agree on this.

I found that these three principles together lead to simple implementations that are also fast and efficient. V8 can optimize them well because the object shapes don't change and the call targets are stable.

## Narrow at all costs

To be honest, the narrowing types are more of an exercise on my part than a necessary feature. The goal is to use TypeScript as far as it'll go when it comes to inferring the resulting types.

Basically, if I know you have a `Success`, then I know that `getOr` returns that success value and not the default. That's why most functions have several overloads: one for a known success, one for a known failure, and one for when it could be either.

The place I went the hardest was `all`. I felt like it was possible at a glance to tell what the resulting type should be, so the trick was to make it happen. That took some wrestling with conditional types, including some disgusting tricks.

### Preventing Union Distribution

TypeScript loves to distribute conditional types over unions. If you want a condition that treats the union as a whole rather than each member individually, you need to wrap it in a tuple.

```ts
  type Bare<R>    = R   extends Success<unknown>   ? "yes" : "no";
  type Wrapped<R> = [R] extends [Success<unknown>] ? "yes" : "no";

  type A = Bare<Success<1> | Failure<2>>;    // "yes" | "no"
  type B = Wrapped<Success<1> | Failure<2>>; // "no"
```

I use this in `all` to merge a messy union into a single type: `Success<1> | Success<2>` becomes `Success<1 | 2>`. 

### Exact Tuples

If you call `all` with a `[Success<1>, Success<2>]` tuple, you know that the answer is exactly `Success<[1, 2]>`, not just `Success<(1 | 2)[]>`. I use tuple type recursion to extract as much type information from the elements as I can. It's extra tricky since TypeScript just runs the condition in the given order, so I have to be careful not to put the more general cases before the specific ones.

### Ugly Any Bits

There's one thing I don't like, the `as any` casts inside the implementation of `all`. We all know what's going on in there, and I really wanted to keep it as efficient as possible code-wise. So, rather than trying to convince TypeScript with convoluted type assertions, I just go with an `as any`.

## Finding the Right Format

Like I keep saying, I wanted to make something that's efficient, because `Result` types can be deeply embedded and frequently used.

For my case, I had two main concerns: speed and memory efficiency.

### The Explored Formats

I considered several ways in which a `Result` could be represented internally, the main concerns being the object shape and the way we discern its type. Here are the variants I explored:

1. *Flagged union*: use a boolean to denote if the value is a Success or Failure.
    1. The value is stored in both as `value`, both have the same shape.
        ```ts
        interface Success<S> { isFail: false; value: S; }
        ```
    2. The value is stored as `s` and `f` respectively, making the shapes different on top of the flag.
        ```ts
        interface Success<S> { isFail: false; s: S; }
        ```
    3. The value is stored as `s` with `f` being null, and vice versa. This gives both the same shape, and each property only holds one type of value.
        ```ts
        interface Success<S> { isFail: false; s: S; f: null; }
        ```
2. *Dual structure*: Differentiated by the specific properties for Success (`s`) and Failure (`f`).  
    ```ts
    interface Success<S> { s: S }
    interface Failure<F> { f: F }
    ```
    The main difference in sub-variants is the implementation of the type guards.
    1. `"s" in r` operator.
    2. `(r as Failure<F>).f == null`, nullish.
    3. `(r as Failure<F>).f === undefined`
3. *Mirrored*: Same properties for both Success and Failure, but only one property is used in each case, the other is `null` or `undefined`.
    ```ts
    interface Success<S> { s: S; f: null; }
    interface Failure<F> { s: null; f: F; }
    ```
    1. Missing prop is `null`, check if `f` is nullish.
    2. Missing prop is `null`, check if `f` is `null`. 
    3. Missing prop is `undefined`, check if `f` is nullish.
    4. Missing prop is `undefined`, check if `f` is `undefined`.
4. *Arrays*: Use arrays instead of objects, storing the failure at `[0]` and success at `[1]`.
    1. Store a null in the other slot, and check for nullish value.
    2. Store a failure as a length 1 array, and success as a length 2 array, and check the length.

### The Chosen Format

Format 2.1 (Dual structure, check with `in`) came out ahead in my tests. I was a bit surprised at first, having assumed that checking for the existence of a property would be slower than checking a nullish value.

My best explanation is that this format plays best with how V8 represents objects. I already knew about hidden classes and how they optimize property access, and tried to make use of them. In the current format, successes and failures have different hidden classes. Since they can be told apart by class alone, `"s" in r` is answered by comparing hidden classes, without reading any property.

My original format was 3.1, so here's what the switch changed:

|                         | `{ succ, fail }` | `{ s }` or `{ f }` |
| ----------------------- | ---------------- | -------------------|
| Memory                  | 40 bytes         | 32 bytes           |
| Check and read          | 20 ns            | 14 ns              |
| `map`                   | 23 ns            | 20 ns              |
| `andThen` then `orElse` | 37 ns            | 36 ns              |

These are micro-benchmarks, to be taken with a grain of salt. I ran them on Node 26 on my personal machine. Each timing averages number and object values. The exact measurements vary a lot, but they're statistically significant enough to indicate a trend.

> I learnt more about hidden classes with this project. I had assumed format 3.1 would generate two different classes, since its properties hold different types of values. It doesn't: both sides share the same one.
