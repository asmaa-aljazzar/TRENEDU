# Local mail configuration change

On 2026-12-20 the user updated the ignored `server/.env`. A read-only `php artisan config:show mail.default` check showed that Laravel now selects `smtp`; the local MySQL migration status still showed the schema as applied. The configured mail host is present and is not a loopback host. No host name, credentials, tokens, or other `.env` values are recorded here.

The change was made by the user, not by the assistant. A reset request was verified earlier using Laravel's `log` mailer, so it does not prove delivery with the new SMTP settings. To verify delivery, send a reset request for an address that can actually receive mail and confirm the link arrives at the React `/reset-password` route. Avoid changing a real account password solely for this check; the backend reset tests already cover token use and invalidation.
