# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-22

### Added

- Readme file
- API docs for core, functional, and object-oriented styles
- This changelog file
- Supported Node versions are now declared: 18 and up

### Changed

- License is now MIT, previously unlicensed.
- Changed internal format to `"s" in r` instead of nullable `fail`.
    - Failures can now hold `null` or `undefined`.
    - `fail("a")` infers a wider `Failure<string>` instead of `Failure<"a">`.
- Running tests is now part of the `prepack` script to ensure tests are always run before publishing.
- Compiled code now targets ES2022 instead of the latest syntax.
- The package only ships compiled code and types, without tests, sources or source maps.
- `IRes` interface replaced by the `Res` type, a union of `Succ` and `Fail`.
    - `Res` works with function taking a `Result`, Core and Functional Style.
    - `isSucc` and `isFail` now narrow the `else` branch.
- `trying` and `tryify` renamed to `resulting` and `resultify` for clarity.

### Removed

- `res` factory, ambiguous and not needed since internal format change.
- `failChecked` factory, no longer needed since `fail` accepts any value.

### Fixed

- `require("zu-res")` actually works without crashing.
- Right types for projects using CommonJS.
- Type of `all` on `Failure[]` now includes a success, since the array could be empty.
- `getElse` on a `Success` no longer includes the callback's return type.

[unreleased]: https://github.com/ZeroUltimax/zu-kit/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/ZeroUltimax/zu-kit/compare/v0.0.0...v0.1.0
[0.0.0]: https://github.com/ZeroUltimax/zu-kit/releases/tag/v0.0.0
