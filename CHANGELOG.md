# Changelog

## Unreleased

### Added

- `NuntlyProvider` now sends through the official [`@nuntly/sdk`](https://www.npmjs.com/package/@nuntly/sdk) 2.0.0. The SDK retries transient failures (rate limits, server errors, network errors and timeouts) and reuses one idempotency key across the retries of a send, so a retried email is delivered once.
- `helpers.otp` accepts the `change-email` OTP type that Better Auth sends when `emailOTP({ changeEmail: { enabled: true } })` is on. The default renderer gives it its own subject and body.

### Changed

- `NuntlyProvider` requires `@nuntly/sdk`, an optional peer dependency: install it next to the plugin (`npm install @nuntly/sdk`). The plugin itself keeps no runtime dependency, and a send without the SDK installed rejects with an install hint.
- `NuntlyProvider`'s `timeout` option now bounds each attempt instead of the whole send. With retries, a send can take longer than `timeout`.
- A failed `NuntlyProvider` send now rejects with the SDK error classes (`APIError` and its subclasses, with `status` and the error code) instead of a plain `Error` whose message was `Nuntly API error (<status>): <body>`. Code that parsed that message should read `error.status` instead.
- `VerificationOTPContext['otpType']` now includes `'change-email'`. A template that maps every OTP type exhaustively, such as a `Record<VerificationOTPContext['otpType'], string>`, needs an entry for it.

### Fixed

- README setup: `helpers.changeEmail` is wired to `user.changeEmail.sendChangeEmailConfirmation` (the former `sendChangeEmailVerification` key no longer exists in Better Auth 1.5 and later, and TypeScript did not flag it, so the email was never sent), the two-factor helper goes under `twoFactor({ otpOptions: { sendOTP } })`, and imports use `@nuntly/better-email`.
- The README setup snippet is now typechecked in CI against Better Auth 1.6 and 1.7.
