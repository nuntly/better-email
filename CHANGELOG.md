# Changelog

## 2.0.1 (2026-12-14)

First 2.0 release on npm. Version 2.0.0 was tagged but never published, so 2.0.1 ships the 2.0.0 changes below unchanged.

### Changed

- The package is published with npm trusted publishing and carries a provenance statement.

## 2.0.0 (2026-12-06, not published to npm)

### Breaking changes

- `NuntlyProvider` requires `@nuntly/sdk`, an optional peer dependency: install it next to the plugin (`npm install @nuntly/sdk`). Without it, a send rejects with an install hint. The plugin itself keeps no runtime dependency, and users of the other providers install nothing new.
- A failed `NuntlyProvider` send now rejects with the SDK error classes (`APIError` and its subclasses, with `status` and the error code) instead of a plain `Error` whose message was `Nuntly API error (<status>): <body>`. Code that parsed that message should read `error.status` instead.
- `NuntlyProvider`'s `timeout` option now bounds each attempt instead of the whole send. With retries, a send can take longer than `timeout`.
- `VerificationOTPContext['otpType']` now includes `'change-email'`. A template that maps every OTP type exhaustively, such as a `Record<VerificationOTPContext['otpType'], string>`, needs an entry for it.

### Added

- `NuntlyProvider` now sends through the official [`@nuntly/sdk`](https://www.npmjs.com/package/@nuntly/sdk) 2.0.0. The SDK retries transient failures (rate limits, server errors, network errors and timeouts) and reuses one idempotency key across the retries of a send, so a retried email is delivered once.
- `helpers.otp` accepts the `change-email` OTP type that Better Auth sends when `emailOTP({ changeEmail: { enabled: true } })` is on. The default renderer gives it its own subject and body.

### Fixed

- README setup: `helpers.changeEmail` is wired to `user.changeEmail.sendChangeEmailConfirmation` (the former `sendChangeEmailVerification` key no longer exists in Better Auth 1.5 and later, and TypeScript did not flag it, so the email was never sent), the two-factor helper goes under `twoFactor({ otpOptions: { sendOTP } })`, and imports use `@nuntly/better-email`.
- The README setup snippet is now typechecked in CI against Better Auth 1.6 and 1.7.

### Upgrading from 1.x

1. If you use `NuntlyProvider`, run `npm install @nuntly/sdk`.
2. If you wired `helpers.changeEmail` to `sendChangeEmailVerification`, move it to `user.changeEmail.sendChangeEmailConfirmation` (Better Auth 1.4 and later).
3. If `onSendError` or your own code reads the error message of a failed Nuntly send, read `error.status` instead.
