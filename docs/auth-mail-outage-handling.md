# Authentication mail outage handling

## Change

- `server/app/Http/Controllers/Auth/RegisteredUserController.php`: registration now creates and signs in the student even if the verification mail transport fails. The 201 response reports whether the verification email was sent, and the account stays unverified.
- `server/app/Http/Controllers/Auth/EmailVerificationNotificationController.php`: resend returns a safe `503` with `mail_unavailable` when the transport fails; the exception is reported server-side.
- `server/app/Http/Controllers/Auth/PasswordResetLinkController.php`: a mail transport outage no longer exposes an exception or whether the requested account exists. All requests retain the same cautious response.
- `client/src/pages/public/StudentAccount.jsx`: registration opens the verification page with an explicit delivery failure notice when needed. Verification copy no longer assumes a message was sent.
- `client/src/services/api.js`: server errors no longer expose raw exception messages; the mail outage code receives a clear retry message.
- `server/tests/Feature/Auth/AuthenticationTest.php`: covers registration, resend, and password recovery during a simulated transport failure.

## Verification

- `php artisan test --filter=AuthenticationTest` passed: 22 tests, 132 assertions.
- `npm run lint` and `npm run build` passed in `client/`.
- In the running browser app, signing in as the seeded unverified student and clicking **Resend verification email** showed: “Verification email could not be sent right now. Please try again later.” No SMTP host or socket details appeared.
- Local connectivity checks to `smtp.gmail.com` ports 465 and 587 both failed. The app cannot deliver real email until the host/network permits SMTP or a working mail provider is configured.

## Open work

- Restore actual mail delivery by allowing outbound SMTP to the configured provider or using an HTTPS mail provider. Do not mark accounts verified or expose verification links as a workaround. Retry the registration and password recovery emails once delivery is restored.
