# Step 4: Breeze API authentication with Sanctum

Implemented on 2026-12-17. This step adapts the official Laravel Breeze API scaffold for this project's roles and existing models. Installed packages: laravel/breeze 2.4.3 (development scaffolding) and laravel/sanctum 4.5.0 (runtime). Composer's dependency audit reported no advisories during installation.

## Behavior

- Public registration creates active **students only**. It sends Laravel's verification email and starts a session. Students can log in before verification to resend/complete verification, but protected API endpoints reject them with 403 until verified.
- Only active admins can create instructors. That endpoint creates an active instructor and an approved instructor profile in a database transaction. A random, unknown password is stored as a hash; no password or token appears in the API response. The instructor receives a **Set your password** email using Laravel's expiring password-reset token. The queued notification is dispatched after the transaction commits.
- Instructors and admins do not receive separate student verification emails and are exempt from student verification middleware. Successful instructor password setup marks email_verified_at because possession of the emailed token proves ownership. Student password resets do not mark the email verified.
- All active accounts can request password resets. Unknown, suspended, and deleted accounts receive the same public response. Password reset and verification tokens expire after 60 minutes by default. Reset tokens are single use. A fresh setup/reset link invalidates the previous reset token, subject to Laravel's 60-second resend throttle.
- Public registration uses minimum eight-character passwords containing letters and numbers, with confirmation. The local admin creation command requires at least twelve characters with letters and numbers. Emails are trimmed and lowercased before validation.
- Login rotates the session ID. Logout invalidates the session and rotates CSRF state. Password reset rotates the remember token; web/Sanctum session middleware rejects sessions carrying an older password hash. No endpoint issues personal access tokens. React uses cookies, not Authorization bearer tokens or localStorage.
- Suspended accounts cannot log in, reset passwords, or access protected endpoints. They can still log out of an existing session. Deleted accounts are excluded by User's SoftDeletes scope.
- No real students, instructors, or admins were created while implementing this step. No real email was sent, and the application database was not migrated.

## Installed commands and scaffolding

Equivalent setup commands, from `server`, using PHP 8.4.1+ with the required extensions:

```powershell
composer require laravel/breeze:^2.0 --dev
composer require laravel/sanctum:^4.0
php artisan package:discover
php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
```

The standard fresh-project command is `php artisan breeze:install api --phpunit`. **Do not run it over this implementation**: the installer overwrites routes/providers and removes Laravel frontend scaffolding. For this existing project, the official API LoginRequest was copied from the installed Breeze package, then Breeze's controller/password-broker/session flow was adapted manually with the Form Requests, API Resources, and role-specific middleware below. Existing project files and tests were preserved.

Composer downloads were run with PHP 8.4.15 and `--no-scripts`, followed by explicit package discovery. The default system PHP 8.3 cannot run the currently installed dependency set. No global PHP settings were changed.

Equivalent generation commands for the new application classes (files already exist):

```powershell
php artisan make:controller Auth/RegisteredUserController
php artisan make:controller Auth/AuthenticatedSessionController
php artisan make:controller Auth/PasswordResetLinkController
php artisan make:controller Auth/NewPasswordController
php artisan make:controller Auth/EmailVerificationNotificationController
php artisan make:controller Auth/VerifyEmailController --invokable
php artisan make:controller Auth/CurrentUserController --invokable
php artisan make:controller Admin/InstructorController --api
php artisan make:request Auth/EmailRequest
php artisan make:request Auth/RegisterRequest
php artisan make:request Auth/LoginRequest
php artisan make:request Auth/ResetPasswordRequest
php artisan make:request Auth/VerifyEmailRequest
php artisan make:request Admin/StoreInstructorRequest
php artisan make:resource Auth/UserResource
php artisan make:resource Admin/InstructorResource
php artisan make:middleware EnsureAccountIsActive
php artisan make:middleware EnsureUserIsAdmin
php artisan make:middleware EnsureStudentEmailIsVerified
php artisan make:notification Auth/InstructorPasswordSetup
php artisan make:command Auth/CreateAdmin
```

## Local environment and running

The local .env had APP_URL=http://localhost and no frontend/Sanctum domains. Only these public URL settings were updated; existing database and SMTP credentials were preserved. The template .env.example also documents MySQL defaults and session settings.

```dotenv
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
SANCTUM_STATEFUL_DOMAINS=localhost:5173,localhost:8000
SESSION_DRIVER=database
SESSION_DOMAIN=null
SESSION_SECURE_COOKIE=false
SESSION_SAME_SITE=lax
QUEUE_CONNECTION=database
```

Use `localhost` consistently for both apps. If React uses port 3000 instead, update FRONTEND_URL and SANCTUM_STATEFUL_DOMAINS together. For deployment, use HTTPS, secure cookies, the actual trusted frontend origin/stateful hosts, and the appropriate shared parent session domain when using subdomains. Sanctum SPA authentication expects the frontend and API to share the same top-level domain.

Configure MySQL and create the database, then run:

```powershell
php artisan config:clear
php artisan migrate
php artisan app:create-admin admin@example.com --name="Project Admin"
php artisan serve --host=localhost --port=8000
```

The admin command prompts for the password twice without echoing it. There is no default admin password and no public admin registration. Do not put passwords in shell arguments.

The existing jobs migration supports queued instructor invitations. Keep this running in another terminal:

```powershell
php artisan queue:work --tries=3
```

Run the worker promptly: the reset token expires 60 minutes after it is created, not 60 minutes after delayed delivery. Check `php artisan queue:failed` if an invitation does not arrive. After correcting SMTP settings, retry the specific failed job or let the instructor request a fresh link through forgot-password. Restart workers after configuration/code changes.

Local testing can use `MAIL_MAILER=log`; generated emails appear in `server/storage/logs/laravel.log` (configured logging channel may differ). For actual delivery, configure MAIL_MAILER=smtp, MAIL_SCHEME, MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM_ADDRESS with your provider. Existing SMTP settings were not replaced, and external SMTP delivery has not been verified. Student verification and ordinary reset emails are synchronous; instructor setup emails are queued. Email content is English initially; Arabic account locale support does not yet include translated mail templates.

The default PHP command on this machine is 8.3. Use the existing Wamp PHP 8.4.15 executable, or update your terminal PATH for this session. A command without global php.ini changes is:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_mysql -d extension=mbstring -d extension=openssl -d extension=fileinfo artisan serve --host=localhost --port=8000
```

Replace `serve --host=localhost --port=8000` with `migrate`, `app:create-admin ...`, or `queue:work --tries=3` as needed. No frontend code was created.

## React and API testing contract

Base URL: `http://localhost:8000`. Import [the Postman collection](../../server/tests/Postman/TRENEDU-auth.postman_collection.json) for ready-made requests. It has not been executed with Postman CLI; automated verification used Laravel's integration tests. Its requests are examples, not a single unattended sequence: follow the prerequisites below and copy email links/tokens manually.

For every request send:

```http
Accept: application/json
Origin: http://localhost:5173
```

For JSON bodies also send `Content-Type: application/json`. Enable cookies/credentials. Before any POST, GET `/sanctum/csrf-cookie`, keep both cookies, and send the URL-decoded XSRF-TOKEN cookie as `X-XSRF-TOKEN`. Also include the session cookie (usually trenedu-session or laravel-session depending on APP_NAME). Postman's cookie jar handles session cookies; the collection's pre-request script adds the XSRF header from the jar. Refresh the CSRF cookie after logout and whenever a session expires. A 419 response means the cookie/token pair is missing or stale.

For a future Axios client, use `baseURL: 'http://localhost:8000'`, `withCredentials: true`, and `withXSRFToken: true`, then request `/sanctum/csrf-cookie` before posting. With fetch, use `credentials: 'include'` and set X-XSRF-TOKEN explicitly. These are integration instructions only; no React files were changed.

### 1. Initialize CSRF cookies

**GET** `/sanctum/csrf-cookie` (no body, no login required).

Expected: **204**, empty body; Set-Cookie headers establish XSRF-TOKEN and the session cookie. CORS allows the configured frontend origin with credentials.

### 2. Register a new student

**POST** `/register` (guest session).

```json
{"name":"New Student","email":"student@example.com","password":"Password123","password_confirmation":"Password123","locale":"en"}
```

Expected **201** (IDs vary):

```json
{"data":{"id":1,"name":"New Student","email":"student@example.com","role":"student","status":"active","avatar":null,"locale":"en","email_verified_at":null,"requires_email_verification":true},"message":"Account created. Please verify your email address."}
```

The session is logged in; the verification email is sent. Supplying role, status, or email_verified_at is rejected with 422 when nonempty; these fields are never accepted from registration. Duplicate email, invalid email, weak password, or confirmation mismatch also returns 422.

### 3. Log in

**POST** `/login` (guest session; log out of the registered student first if testing login separately).

```json
{"email":"student@example.com","password":"Password123","remember":false}
```

Expected **200**:

```json
{"data":{"id":1,"name":"New Student","email":"student@example.com","role":"student","status":"active","avatar":null,"locale":"en","email_verified_at":null,"requires_email_verification":true}}
```

Verified accounts return their timestamp and requires_email_verification=false. Wrong credentials, suspended accounts, and deleted accounts return 422 with an email validation error. Breeze blocks login after five failed attempts per account/email and IP, returning a throttle validation message (422). A separate route throttle can return 429.

### 4. Resend student verification

**POST** `/email/verification-notification` (logged-in active student; body `{}`).

Expected **200**:

```json
{"message":"Verification link sent."}
```

Already verified students, instructors, and admins receive **200** with `{"message":"Email verification is not required."}` and no email. Guests get 401. This endpoint is limited to six requests/minute.

### 5. Follow the verification email

**GET** the **complete signed backend URL from the email**, for example `/verify-email/1/<email-hash>?expires=<timestamp>&signature=<signature>`. Do not invent or edit its hash, expiry, hostname, or signature. No body. Use the same student's authenticated cookie session.

With Accept: application/json, expected **200**:

```json
{"message":"Email verified successfully."}
```

A normal browser navigation returns **302** to `http://localhost:5173/email-verified?verified=1`. The future React app must implement that page. If the link is opened in a different browser/device or after logout, authenticate as that student first and retry the original link; unauthenticated requests return 401 and verification is not completed. A frontend can preserve the URL during login. Expired, tampered, wrong-account, wrong-email-hash, or nonstudent verification links return 403. Already verified students can safely revisit a still-valid link.

### 6. Get the current authenticated user

**GET** `/api/user` (no body; authenticated, active, verified student or active instructor/admin).

Expected **200**:

```json
{"data":{"id":1,"name":"New Student","email":"student@example.com","role":"student","status":"active","avatar":null,"locale":"en","email_verified_at":"2026-12-17T12:00:00.000000Z","requires_email_verification":false}}
```

Guests get 401; an unverified student gets **403** with `{"message":"Please verify your email address."}`. Suspended users get 403. Extra debug fields may appear in errors locally when APP_DEBUG=true.

### 7. Log out

**POST** `/logout` (authenticated session; body `{}`).

Expected **204**, empty body. Subsequent `/api/user` calls return 401. Fetch fresh CSRF cookies before another login/register/reset request.

### 8. Request a password reset

**POST** `/forgot-password` (guest session).

```json
{"email":"student@example.com"}
```

Expected **200**, regardless of whether an active account exists:

```json
{"message":"If an active account exists for this email, a password reset link has been sent."}
```

For an active account the broker sends a reset email, unless its resend throttle applies. For an instructor who has not completed setup, it queues the instructor setup email instead. This is also the recovery path for an expired invitation. Logged-in sessions must log out first; guest middleware rejects authenticated calls. The route allows six requests/minute per IP, with a separate 60-second broker throttle per account.

### 9. Reset/set a password

The email link points to the future React page `http://localhost:5173/reset-password?token=<token>&email=<encoded-email>`. React should read those query parameters and show a password form. Until React exists, copy the email/token into this request manually.

**POST** `/reset-password` (guest session):

```json
{"token":"COPY_TOKEN_FROM_EMAIL","email":"student@example.com","password":"NewPassword123","password_confirmation":"NewPassword123"}
```

Expected **200**:

```json
{"message":"Your password has been reset. Please log in."}
```

The user is not automatically logged in. Invalid/expired/reused tokens, mismatched passwords, and inactive accounts return **422**. A student still needs the separate verification link; an instructor completes email ownership confirmation as part of setup.

### 10. Admin creates an instructor

First create the admin with the Artisan command, initialize CSRF, and log in through `/login` using that admin. Do not test this from the student's session.

**POST** `/api/admin/instructors`:

```json
{"name":"New Instructor","email":"instructor@example.com","locale":"en","headline":"Laravel instructor","bio":"I teach backend development.","portfolio_url":"https://example.com/portfolio"}
```

Expected **201** (IDs/timestamps vary):

```json
{"data":{"id":2,"name":"New Instructor","email":"instructor@example.com","role":"instructor","status":"active","avatar":null,"locale":"en","email_verified_at":null,"requires_email_verification":false,"profile":{"id":1,"headline":"Laravel instructor","bio":"I teach backend development.","portfolio_url":"https://example.com/portfolio","approval_status":"approved","approved_by":3,"approved_at":"2026-12-17T12:00:00.000000Z"}},"message":"Instructor created. A password setup email has been queued."}
```

This uses Route::apiResource(...)->only('store'); no unrelated instructor CRUD endpoints are exposed. Guests get 401; students, instructors, and suspended admins get 403. Duplicate email and supplied password/role/status/approval fields return 422. Run the queue worker to deliver the email. The instructor opens the setup link, posts to `/reset-password`, then logs in. A fresh/isolated browser session avoids reusing the admin's authenticated session during instructor setup.

## File responsibilities

- `app/Http/Controllers/Auth`: Breeze-style registration, sessions, password broker, verification, current user.
- `app/Http/Requests/Auth`: normalized email, registration/login/reset validation, signed-link user/hash authorization.
- `app/Http/Resources/Auth/UserResource.php`: explicit safe account response.
- `app/Http/Controllers/Admin/InstructorController.php`, `Requests/Admin/StoreInstructorRequest.php`, `Resources/Admin/InstructorResource.php`: admin-only instructor provisioning and response.
- `app/Http/Middleware`: active-account, admin-role, student-verification guards.
- `app/Notifications/Auth/InstructorPasswordSetup.php`: queued setup email using the standard reset broker/token.
- `app/Console/Commands/Auth/CreateAdmin.php`: local bootstrap command with hidden password prompts.
- `app/Models/User.php`: MustVerifyEmail contract, student-only verification notification, instructor setup notification, Sanctum trait; existing relationships remain intact.
- `app/Providers/AppServiceProvider.php`: frontend reset-link URL, encoding token/email query parameters correctly.
- `bootstrap/app.php`: API routes, stateful Sanctum middleware, role/verification aliases, web password-hash session checks, JSON errors.
- `routes/auth.php`: cookie/session authentication routes under the web middleware stack (CSRF enabled).
- `routes/api.php` and `routes/api/admin.php`: protected API endpoints with domain/role grouping.
- `config/cors.php`, `config/sanctum.php`, `config/app.php`, `.env.example`: React origin, stateful domains, cookies, and frontend link settings.
- `database/migrations/2026_12_17_101548_create_personal_access_tokens_table.php`: Sanctum's published token table; application migration has not been run.
- `database/factories/UserFactory.php`: explicitly supplies student/active/en defaults so test factory instances reflect database defaults without requiring refresh().

## Verification

Feature tests cover student registration, role escalation, duplicate accounts, login/logout, login throttling, suspended/deleted users, student-only verification/resend, signed-link identity/hash/expiry/tampering checks, browser redirects, password reset URL/token lifecycle, old-session invalidation, credentialed CORS, and CSRF enforcement on both web and stateful admin API requests. Admin tests cover authorization, approved profiles, setup notifications, reset/login, expired-invitation recovery, and the admin bootstrap command. Notification::fake() prevents delivery during tests.

Run from `server`:

```powershell
& 'C:\wamp64\bin\php\php8.4.15\php.exe' -n -d extension_dir=C:\wamp64\bin\php\php8.4.15\ext -d extension=pdo_sqlite -d extension=mbstring -d extension=openssl -d extension=fileinfo vendor/phpunit/phpunit/phpunit
```

Tests use isolated SQLite in memory. They do not prove live SMTP delivery, MySQL execution, or an actual React/browser integration. Those require the configured local services and future frontend.

## References

- [Laravel Sanctum SPA authentication](https://laravel.com/docs/12.x/sanctum#spa-authentication): credentialed session cookies, CSRF handshake, stateful domains, and API middleware.
- [Laravel password resets](https://laravel.com/docs/12.x/passwords): password broker and frontend URL customization.
- [Official Breeze API scaffold](https://github.com/laravel/breeze/tree/2.x/stubs/api): source scaffolding adapted here; installed vendor files were inspected for the exact package version.

## Full implementation code

The following snapshots contain the full application code and configuration files changed or added in this step. Paths are relative to the repository root. Generated composer.lock and executable integration tests are available directly in the repository; the Composer package constraints are included in composer.json below. The ignored local .env is intentionally not reproduced because it contains credentials.

### server/composer.json

```json
{
    "$schema": "https://getcomposer.org/schema.json",
    "name": "laravel/laravel",
    "type": "project",
    "description": "The skeleton application for the Laravel framework.",
    "keywords": ["laravel", "framework"],
    "license": "MIT",
    "require": {
        "php": "^8.2",
        "laravel/framework": "^12.0",
        "laravel/sanctum": "^4.0",
        "laravel/tinker": "^2.10.1"
    },
    "require-dev": {
        "fakerphp/faker": "^1.23",
        "laravel/breeze": "^2.0",
        "laravel/pail": "^1.2.2",
        "laravel/pint": "^1.24",
        "laravel/sail": "^1.41",
        "mockery/mockery": "^1.6",
        "nunomaduro/collision": "^8.6",
        "phpunit/phpunit": "^11.5.50"
    },
    "autoload": {
        "psr-4": {
            "App\\": "app/",
            "Database\\Factories\\": "database/factories/",
            "Database\\Seeders\\": "database/seeders/"
        }
    },
    "autoload-dev": {
        "psr-4": {
            "Tests\\": "tests/"
        }
    },
    "scripts": {
        "setup": [
            "composer install",
            "@php -r \"file_exists('.env') || copy('.env.example', '.env');\"",
            "@php artisan key:generate",
            "@php artisan migrate --force",
            "npm install",
            "npm run build"
        ],
        "dev": [
            "Composer\\Config::disableProcessTimeout",
            "npx concurrently -c \"#93c5fd,#c4b5fd,#fb7185,#fdba74\" \"php artisan serve\" \"php artisan queue:listen --tries=1 --timeout=0\" \"php artisan pail --timeout=0\" \"npm run dev\" --names=server,queue,logs,vite --kill-others"
        ],
        "test": [
            "@php artisan config:clear --ansi",
            "@php artisan test"
        ],
        "post-autoload-dump": [
            "Illuminate\\Foundation\\ComposerScripts::postAutoloadDump",
            "@php artisan package:discover --ansi"
        ],
        "post-update-cmd": [
            "@php artisan vendor:publish --tag=laravel-assets --ansi --force"
        ],
        "post-root-package-install": [
            "@php -r \"file_exists('.env') || copy('.env.example', '.env');\""
        ],
        "post-create-project-cmd": [
            "@php artisan key:generate --ansi",
            "@php -r \"file_exists('database/database.sqlite') || touch('database/database.sqlite');\"",
            "@php artisan migrate --graceful --ansi"
        ],
        "pre-package-uninstall": [
            "Illuminate\\Foundation\\ComposerScripts::prePackageUninstall"
        ]
    },
    "extra": {
        "laravel": {
            "dont-discover": []
        }
    },
    "config": {
        "optimize-autoloader": true,
        "preferred-install": "dist",
        "sort-packages": true,
        "allow-plugins": {
            "pestphp/pest-plugin": true,
            "php-http/discovery": true
        }
    },
    "minimum-stability": "stable",
    "prefer-stable": true
}
```

### server/.env.example

```dotenv
APP_NAME=TRENEDU
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
SANCTUM_STATEFUL_DOMAINS=localhost:5173,localhost:8000

APP_LOCALE=en
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=en_US

APP_MAINTENANCE_DRIVER=file
# APP_MAINTENANCE_STORE=database

# PHP_CLI_SERVER_WORKERS=4

BCRYPT_ROUNDS=12

LOG_CHANNEL=stack
LOG_STACK=single
LOG_DEPRECATIONS_CHANNEL=null
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=trenedu
DB_USERNAME=root
DB_PASSWORD=

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
SESSION_PATH=/
SESSION_DOMAIN=null
SESSION_SECURE_COOKIE=false
SESSION_SAME_SITE=lax

BROADCAST_CONNECTION=log
FILESYSTEM_DISK=local
QUEUE_CONNECTION=database

CACHE_STORE=database
# CACHE_PREFIX=

MEMCACHED_HOST=127.0.0.1

REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379

MAIL_MAILER=log
MAIL_SCHEME=null
MAIL_HOST=127.0.0.1
MAIL_PORT=2525
MAIL_USERNAME=null
MAIL_PASSWORD=null
MAIL_FROM_ADDRESS="hello@example.com"
MAIL_FROM_NAME="${APP_NAME}"

AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=us-east-1
AWS_BUCKET=
AWS_USE_PATH_STYLE_ENDPOINT=false

VITE_APP_NAME="${APP_NAME}"
```

### server/bootstrap/app.php

```php
<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        $middleware->alias([
            'active' => \App\Http\Middleware\EnsureAccountIsActive::class,
            'admin' => \App\Http\Middleware\EnsureUserIsAdmin::class,
            'verified' => \App\Http\Middleware\EnsureStudentEmailIsVerified::class,
        ]);
        $middleware->web(append: [\Illuminate\Session\Middleware\AuthenticateSession::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn () => true);
    })->create();
```

### server/app/Models/User.php

```php
<?php

namespace App\Models;

use App\Notifications\Auth\InstructorPasswordSetup;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens;
    use HasFactory;
    use Notifiable;
    use SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'password',
        'avatar',
        'locale',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function requiresEmailVerification(): bool
    {
        return $this->role === 'student';
    }

    public function sendEmailVerificationNotification(): void
    {
        if ($this->requiresEmailVerification()) {
            $this->notify(new VerifyEmail());
        }
    }

    public function sendPasswordResetNotification($token): void
    {
        $notification = $this->role === 'instructor' && ! $this->hasVerifiedEmail()
            ? new InstructorPasswordSetup($token)
            : new ResetPassword($token);

        $this->notify($notification);
    }

    public function instructorProfile(): HasOne
    {
        return $this->hasOne(InstructorProfile::class, 'user_id');
    }

    public function approvedInstructorProfiles(): HasMany
    {
        return $this->hasMany(InstructorProfile::class, 'approved_by');
    }

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class, 'instructor_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'student_id');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'student_id');
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class, 'student_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'student_id');
    }

    public function reviewReports(): HasMany
    {
        return $this->hasMany(ReviewReport::class, 'reporter_id');
    }

    public function resolvedReviewReports(): HasMany
    {
        return $this->hasMany(ReviewReport::class, 'resolved_by');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'instructor_id');
    }
}
```

### server/app/Providers/AppServiceProvider.php

```php
<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (object $user, string $token): string {
            return rtrim(config('app.frontend_url'), '/').'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]);
        });
    }
}
```

### server/config/app.php

```php
<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Application Name
    |--------------------------------------------------------------------------
    |
    | This value is the name of your application, which will be used when the
    | framework needs to place the application's name in a notification or
    | other UI elements where an application name needs to be displayed.
    |
    */

    'name' => env('APP_NAME', 'Laravel'),

    /*
    |--------------------------------------------------------------------------
    | Application Environment
    |--------------------------------------------------------------------------
    |
    | This value determines the "environment" your application is currently
    | running in. This may determine how you prefer to configure various
    | services the application utilizes. Set this in your ".env" file.
    |
    */

    'env' => env('APP_ENV', 'production'),

    /*
    |--------------------------------------------------------------------------
    | Application Debug Mode
    |--------------------------------------------------------------------------
    |
    | When your application is in debug mode, detailed error messages with
    | stack traces will be shown on every error that occurs within your
    | application. If disabled, a simple generic error page is shown.
    |
    */

    'debug' => (bool) env('APP_DEBUG', false),

    /*
    |--------------------------------------------------------------------------
    | Application URL
    |--------------------------------------------------------------------------
    |
    | This URL is used by the console to properly generate URLs when using
    | the Artisan command line tool. You should set this to the root of
    | the application so that it's available within Artisan commands.
    |
    */

    'url' => env('APP_URL', 'http://localhost'),

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    /*
    |--------------------------------------------------------------------------
    | Application Timezone
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default timezone for your application, which
    | will be used by the PHP date and date-time functions. The timezone
    | is set to "UTC" by default as it is suitable for most use cases.
    |
    */

    'timezone' => 'UTC',

    /*
    |--------------------------------------------------------------------------
    | Application Locale Configuration
    |--------------------------------------------------------------------------
    |
    | The application locale determines the default locale that will be used
    | by Laravel's translation / localization methods. This option can be
    | set to any locale for which you plan to have translation strings.
    |
    */

    'locale' => env('APP_LOCALE', 'en'),

    'fallback_locale' => env('APP_FALLBACK_LOCALE', 'en'),

    'faker_locale' => env('APP_FAKER_LOCALE', 'en_US'),

    /*
    |--------------------------------------------------------------------------
    | Encryption Key
    |--------------------------------------------------------------------------
    |
    | This key is utilized by Laravel's encryption services and should be set
    | to a random, 32 character string to ensure that all encrypted values
    | are secure. You should do this prior to deploying the application.
    |
    */

    'cipher' => 'AES-256-CBC',

    'key' => env('APP_KEY'),

    'previous_keys' => [
        ...array_filter(
            explode(',', (string) env('APP_PREVIOUS_KEYS', ''))
        ),
    ],

    /*
    |--------------------------------------------------------------------------
    | Maintenance Mode Driver
    |--------------------------------------------------------------------------
    |
    | These configuration options determine the driver used to determine and
    | manage Laravel's "maintenance mode" status. The "cache" driver will
    | allow maintenance mode to be controlled across multiple machines.
    |
    | Supported drivers: "file", "cache"
    |
    */

    'maintenance' => [
        'driver' => env('APP_MAINTENANCE_DRIVER', 'file'),
        'store' => env('APP_MAINTENANCE_STORE', 'database'),
    ],

];
```

### server/config/cors.php

```php
<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie', 'register', 'login', 'logout', 'forgot-password',
        'reset-password', 'email/*', 'verify-email/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
```

### server/config/sanctum.php

```php
<?php

use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Laravel\Sanctum\Http\Middleware\AuthenticateSession;
use Laravel\Sanctum\Sanctum;

return [

    /*
    |--------------------------------------------------------------------------
    | Stateful Domains
    |--------------------------------------------------------------------------
    |
    | Requests from the following domains / hosts will receive stateful API
    | authentication cookies. Typically, these should include your local
    | and production domains which access your API via a frontend SPA.
    |
    */

    'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', sprintf(
        '%s%s',
        'localhost,localhost:5173,127.0.0.1,127.0.0.1:8000,::1',
        Sanctum::currentApplicationUrlWithPort(),
        // Sanctum::currentRequestHost(),
    ))),

    /*
    |--------------------------------------------------------------------------
    | Sanctum Guards
    |--------------------------------------------------------------------------
    |
    | This array contains the authentication guards that will be checked when
    | Sanctum is trying to authenticate a request. If none of these guards
    | are able to authenticate the request, Sanctum will use the bearer
    | token that's present on an incoming request for authentication.
    |
    */

    'guard' => ['web'],

    /*
    |--------------------------------------------------------------------------
    | Expiration Minutes
    |--------------------------------------------------------------------------
    |
    | This value controls the number of minutes until an issued token will be
    | considered expired. This will override any values set in the token's
    | "expires_at" attribute, but first-party sessions are not affected.
    |
    */

    'expiration' => null,

    /*
    |--------------------------------------------------------------------------
    | Token Prefix
    |--------------------------------------------------------------------------
    |
    | Sanctum can prefix new tokens in order to take advantage of numerous
    | security scanning initiatives maintained by open source platforms
    | that notify developers if they commit tokens into repositories.
    |
    | See: https://docs.github.com/en/code-security/secret-scanning/about-secret-scanning
    |
    */

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),

    /*
    |--------------------------------------------------------------------------
    | Sanctum Middleware
    |--------------------------------------------------------------------------
    |
    | When authenticating your first-party SPA with Sanctum you may need to
    | customize some of the middleware Sanctum uses while processing the
    | request. You may change the middleware listed below as required.
    |
    */

    'middleware' => [
        'authenticate_session' => AuthenticateSession::class,
        'encrypt_cookies' => EncryptCookies::class,
        'validate_csrf_token' => ValidateCsrfToken::class,
    ],

];
```

### server/database/factories/UserFactory.php

```php
<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'role' => 'student',
            'status' => 'active',
            'locale' => 'en',
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }
}
```

### server/database/migrations/2026_12_17_101548_create_personal_access_tokens_table.php

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->text('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('personal_access_tokens');
    }
};
```

### server/routes/web.php

```php
<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

require __DIR__.'/auth.php';
```

### server/routes/auth.php

```php
<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\VerifyEmailController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::post('/register', [RegisteredUserController::class, 'store'])->middleware('throttle:6,1')->name('register');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])->middleware('throttle:20,1')->name('login');
    Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])->middleware('throttle:6,1')->name('password.email');
    Route::post('/reset-password', [NewPasswordController::class, 'store'])->middleware('throttle:6,1')->name('password.store');
});

Route::middleware(['auth:web', 'active'])->group(function () {
    Route::get('/verify-email/{id}/{hash}', VerifyEmailController::class)
        ->middleware(['signed', 'throttle:6,1'])->name('verification.verify');
    Route::post('/email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
        ->middleware('throttle:6,1')->name('verification.send');
});

Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])->middleware('auth:web')->name('logout');
```

### server/routes/api.php

```php
<?php

use App\Http\Controllers\Auth\CurrentUserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active', 'verified'])->group(function () {
    Route::get('/user', CurrentUserController::class)->name('user.show');
    require __DIR__.'/api/admin.php';
});
```

### server/routes/api/admin.php

```php
<?php

use App\Http\Controllers\Admin\InstructorController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->name('admin.')->middleware('admin')->group(function () {
    Route::apiResource('instructors', InstructorController::class)->only('store');
});
```

### server/app/Console/Commands/Auth/CreateAdmin.php

```php
<?php

namespace App\Console\Commands\Auth;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class CreateAdmin extends Command
{
    protected $signature = 'app:create-admin {email} {--name=}';

    protected $description = 'Create an administrator account using a hidden password prompt';

    public function handle(): int
    {
        $data = [
            'email' => Str::lower(trim($this->argument('email'))),
            'name' => $this->option('name') ?: $this->ask('Name'),
            'password' => $this->secret('Password (at least 12 characters, letters and numbers)'),
            'password_confirmation' => $this->secret('Confirm password'),
        ];

        $validator = Validator::make($data, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(12)->letters()->numbers()],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = new User(collect($data)->only(['name', 'email', 'password'])->all());
        $user->role = 'admin';
        $user->status = 'active';
        $user->save();

        $this->info('Administrator created. You can now log in.');

        return self::SUCCESS;
    }
}
```

### server/app/Http/Controllers/Auth/AuthenticatedSessionController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\Auth\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

class AuthenticatedSessionController extends Controller
{
    public function store(LoginRequest $request): UserResource
    {
        $request->authenticate();
        $request->session()->regenerate();

        return new UserResource($request->user());
    }

    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
```

### server/app/Http/Controllers/Auth/CurrentUserController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\Auth\UserResource;
use Illuminate\Http\Request;

class CurrentUserController extends Controller
{
    public function __invoke(Request $request): UserResource
    {
        return new UserResource($request->user());
    }
}
```

### server/app/Http/Controllers/Auth/EmailVerificationNotificationController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailVerificationNotificationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->requiresEmailVerification() || $user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email verification is not required.']);
        }

        $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'Verification link sent.']);
    }
}
```

### server/app/Http/Controllers/Auth/NewPasswordController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class NewPasswordController extends Controller
{
    public function store(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            [...$request->validated(), 'status' => 'active'],
            function (User $user, string $password): void {
                $user->password = $password;
                $user->setRememberToken(Str::random(60));

                // The emailed setup token proves ownership of an instructor's email.
                if ($user->role === 'instructor' && ! $user->hasVerifiedEmail()) {
                    $user->email_verified_at = now();
                }

                $user->save();
                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => [__($status)]]);
        }

        return response()->json(['message' => 'Your password has been reset. Please log in.']);
    }
}
```

### server/app/Http/Controllers/Auth/PasswordResetLinkController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;

class PasswordResetLinkController extends Controller
{
    public function store(EmailRequest $request): JsonResponse
    {
        Password::sendResetLink([...$request->validated(), 'status' => 'active']);

        return response()->json([
            'message' => 'If an active account exists for this email, a password reset link has been sent.',
        ]);
    }
}
```

### server/app/Http/Controllers/Auth/RegisteredUserController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\Auth\UserResource;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class RegisteredUserController extends Controller
{
    public function store(RegisterRequest $request): JsonResponse
    {
        $user = new User($request->safe()->only(['name', 'email', 'password', 'locale']));
        $user->role = 'student';
        $user->status = 'active';
        $user->save();
        $user->refresh();

        event(new Registered($user));
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return (new UserResource($user))->additional([
            'message' => 'Account created. Please verify your email address.',
        ])->response()->setStatusCode(201);
    }
}
```

### server/app/Http/Controllers/Auth/VerifyEmailController.php

```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyEmailRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;

class VerifyEmailController extends Controller
{
    public function __invoke(VerifyEmailRequest $request): JsonResponse|RedirectResponse
    {
        $request->fulfill();

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Email verified successfully.']);
        }

        return redirect(rtrim(config('app.frontend_url'), '/').'/email-verified?verified=1');
    }
}
```

### server/app/Http/Controllers/Admin/InstructorController.php

```php
<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreInstructorRequest;
use App\Http\Resources\Admin\InstructorResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use RuntimeException;

class InstructorController extends Controller
{
    public function store(StoreInstructorRequest $request): JsonResponse
    {
        $user = DB::transaction(function () use ($request): User {
            $user = new User($request->safe()->only(['name', 'email', 'locale']));
            $user->password = Str::random(64);
            $user->role = 'instructor';
            $user->status = 'active';
            $user->save();

            $user->instructorProfile()->create([
                ...$request->safe()->only(['headline', 'bio', 'portfolio_url']),
                'approval_status' => 'approved',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);

            if (Password::sendResetLink(['email' => $user->email]) !== Password::RESET_LINK_SENT) {
                throw new RuntimeException('Unable to create the instructor password setup link.');
            }

            return $user;
        });

        return (new InstructorResource($user->fresh()->load('instructorProfile')))->additional([
            'message' => 'Instructor created. A password setup email has been queued.',
        ])->response()->setStatusCode(201);
    }
}
```

### server/app/Http/Requests/Admin/StoreInstructorRequest.php

```php
<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Auth\EmailRequest;

class StoreInstructorRequest extends EmailRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [...parent::rules()['email'], 'unique:users,email'],
            'locale' => ['sometimes', 'in:en,ar'],
            'headline' => ['nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:10000'],
            'portfolio_url' => ['nullable', 'url:http,https', 'max:2048'],
            'password' => ['prohibited'],
            'role' => ['prohibited'],
            'status' => ['prohibited'],
            'email_verified_at' => ['prohibited'],
            'approval_status' => ['prohibited'],
            'approved_by' => ['prohibited'],
        ];
    }
}
```

### server/app/Http/Requests/Auth/EmailRequest.php

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class EmailRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['email' => ['required', 'string', 'email', 'max:255']];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower(trim($this->input('email')))]);
        }
    }
}
```

### server/app/Http/Requests/Auth/LoginRequest.php

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    /**
     * The resolved rate limiting throttle key.
     */
    protected ?string $throttleKey = null;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * Attempt to authenticate the request's credentials.
     *
     * @throws ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        if (! Auth::attempt([
            ...$this->only('email', 'password'),
            'status' => 'active',
        ], $this->boolean('remember'))) {
            RateLimiter::hit($this->throttleKey());

            throw ValidationException::withMessages([
                'email' => __('auth.failed'),
            ]);
        }

        RateLimiter::clear($this->throttleKey());
    }

    /**
     * Ensure the login request is not rate limited.
     *
     * @throws ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    /**
     * Get the rate limiting throttle key for the request.
     */
    public function throttleKey(): string
    {
        if ($this->throttleKey !== null) {
            return $this->throttleKey;
        }

        $email = $this->input('email');

        $user = is_string($email) && $email !== ''
            ? Auth::getProvider()->retrieveByCredentials(['email' => $email])
            : null;

        return $this->throttleKey = $user
            ? 'user:'.$user->getAuthIdentifier().'|'.$this->ip()
            : Str::transliterate(Str::lower($this->input('email')).'|'.$this->ip());
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower(trim($this->input('email')))]);
        }
    }
}
```

### server/app/Http/Requests/Auth/RegisterRequest.php

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Validation\Rules\Password;

class RegisterRequest extends EmailRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [...parent::rules()['email'], 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
            'locale' => ['sometimes', 'in:en,ar'],
            'role' => ['prohibited'],
            'status' => ['prohibited'],
            'email_verified_at' => ['prohibited'],
        ];
    }
}
```

### server/app/Http/Requests/Auth/ResetPasswordRequest.php

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Validation\Rules\Password;

class ResetPasswordRequest extends EmailRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'token' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ];
    }
}
```

### server/app/Http/Requests/Auth/VerifyEmailRequest.php

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Auth\EmailVerificationRequest;

class VerifyEmailRequest extends EmailVerificationRequest
{
    public function authorize(): bool
    {
        return $this->user()->requiresEmailVerification() && parent::authorize();
    }
}
```

### server/app/Http/Resources/Admin/InstructorResource.php

```php
<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Auth\UserResource;
use Illuminate\Http\Request;

class InstructorResource extends UserResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'profile' => $this->whenLoaded('instructorProfile', fn () => [
                'id' => $this->instructorProfile->id,
                'headline' => $this->instructorProfile->headline,
                'bio' => $this->instructorProfile->bio,
                'portfolio_url' => $this->instructorProfile->portfolio_url,
                'approval_status' => $this->instructorProfile->approval_status,
                'approved_by' => $this->instructorProfile->approved_by,
                'approved_at' => $this->instructorProfile->approved_at?->toISOString(),
            ]),
        ];
    }
}
```

### server/app/Http/Resources/Auth/UserResource.php

```php
<?php

namespace App\Http\Resources\Auth;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'status' => $this->status,
            'avatar' => $this->avatar,
            'locale' => $this->locale,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'requires_email_verification' => $this->requiresEmailVerification() && ! $this->hasVerifiedEmail(),
        ];
    }
}
```

### server/app/Http/Middleware/EnsureAccountIsActive.php

```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($request->user()?->status === 'active', 403, 'Your account is suspended.');

        return $next($request);
    }
}
```

### server/app/Http/Middleware/EnsureStudentEmailIsVerified.php

```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStudentEmailIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        abort_unless($user, 401, 'Unauthenticated.');
        abort_if($user->requiresEmailVerification() && ! $user->hasVerifiedEmail(), 403, 'Please verify your email address.');

        return $next($request);
    }
}
```

### server/app/Http/Middleware/EnsureUserIsAdmin.php

```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($request->user()?->role === 'admin', 403, 'Administrator access is required.');

        return $next($request);
    }
}
```

### server/app/Notifications/Auth/InstructorPasswordSetup.php

```php
<?php

namespace App\Notifications\Auth;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

class InstructorPasswordSetup extends ResetPassword implements ShouldQueue
{
    use Queueable;

    public function __construct($token)
    {
        parent::__construct($token);
        $this->afterCommit();
    }

    protected function buildMailMessage($url): MailMessage
    {
        return (new MailMessage())
            ->subject('Set up your instructor account')
            ->line('An administrator has created an instructor account for you.')
            ->action('Set your password', $url)
            ->line('This link expires in '.config('auth.passwords.users.expire').' minutes.')
            ->line('If the link expires, request another one from the forgot password page.')
            ->line('If you were not expecting this account, you can ignore this email.');
    }
}
```
