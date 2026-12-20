# TRENEDU
 
TRENEDU is a full-stack learning management system (LMS) for creative and technical courses. Students browse and buy courses, learn through lessons, quizzes, and assignments, and track their progress. Instructors build and sell courses, grade work, and get paid. Admins approve instructors and courses and oversee the platform.
 
The repository is a monorepo with a **React** single-page app in [`client/`](client) and a **Laravel** API in [`server/`](server).
 
## Project resources
 
- [Trello board](https://trello.com/b/t9xi4Q7X/group1teama): task tracking and sprint planning
- [Miro board](https://miro.com/app/board/uXjVECYCzI4=/): brainstorming and planning
- [Figma design](https://www.figma.com/design/v8JuHGpHc18ZUrGHMiyzpZ/TRENEDU-—-Creative-LMS?node-id=16-2&p=f&t=xBU1VgxBTDJPKa7h-0): UI design for TRENEDU, Creative LMS
 
## Features
 
**Students**
- Browse, search, and filter the public course catalog by category
- Register, verify email, sign in, and recover a password
- Buy courses with Stripe Checkout, or enroll in free courses
- Follow lessons with saved progress, take quizzes, and submit assignments
- My Courses, a personal dashboard, payment history, and personalized course recommendations
 
**Instructors**
- Apply for approval, manage a public profile, and appear in the instructor directory
- Create courses and lessons, add resources, and build quizzes and assignments
- AI-assisted quiz generation and grade suggestions (powered by OpenRouter, optional)
- Grading queue, enrolled students, course performance, and analytics
- Premium subscription billing and Stripe Connect payouts with settlement tracking
 
**Admins**
- Review and approve instructors and courses
- Manage users and categories
- View platform totals, transactions, and review reports
 
## Tech stack
 
| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, React Router 7, Redux Toolkit, Axios, React Aria Components, Sonner, React Markdown |
| Backend | Laravel 12 (PHP 8.2+), Laravel Sanctum (cookie-based SPA authentication), PHPUnit |
| Database | MySQL |
| Payments | Stripe (Checkout, Billing, Connect) |
| AI (optional) | OpenRouter |
 
## Repository structure
 
```
TRENEDU/
├── client/    React app (Vite)
│   └── src/   app, pages, components, features, layouts, services, hooks, styles
├── server/    Laravel API
│   ├── app/       Models, Policies, Services, Http (Controllers, Requests, Resources)
│   ├── database/  Migrations, factories, seeders
│   ├── routes/    api/ (admin, catalog, instructor, student), auth, web
│   └── tests/     Feature and unit tests
└── docs/      Handoff notes and API guides (start at docs/project-memory/README.md)
```
 
## Getting started
 
### Prerequisites
 
- Node.js 22.12+ (22.x) or Node.js 24 LTS, with npm
- PHP 8.2+ and Composer
- MySQL
 
### 1. Backend (`server/`)
 
```bash
cd server
composer install
cp .env.example .env
php artisan key:generate
```
 
Open `server/.env` and set your database connection (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`). Create the database, then run the migrations:
 
```bash
php artisan migrate
php artisan serve
```
 
The API runs at `http://localhost:8000`.
 
### 2. Frontend (`client/`)
 
```bash
cd client
npm ci
cp .env.example .env
npm run dev
```
 
Open the URL Vite prints, usually `http://localhost:5173`. On Windows PowerShell, use `Copy-Item .env.example .env` for the copy step.
 
`VITE_API_BASE_URL` in `client/.env` must point to the Laravel origin (default `http://localhost:8000`). Use the same hostname for both servers in local development, such as `localhost`, so Sanctum's cookie authentication works. Only put public values in `VITE_` variables, because Vite exposes them to the browser.
 
### Demo accounts
 
For the sample creative catalog, set `TRENEDU_CATALOG_PASSWORD` in your shell to a password of at least 16 characters, then run `php artisan db:seed` from `server`. The default seeder creates photography, content creation, and editing courses on an empty local or testing database. It skips databases with existing users or courses.
 
| Email | Role |
| --- | --- |
| `amina.saleh@trenedu.test` | Admin |
| `maya.nasser@trenedu.test` | Approved photography instructor |
| `lina.haddad@trenedu.test` | Student with enrollments and progress |
 
Use the password you supplied through `TRENEDU_CATALOG_PASSWORD` to sign in. The [catalog seeding note](docs/default-creative-seeder.md) describes the separate engineering fixtures.
 
## Configuration
 
Key variables in `server/.env`:
 
| Variable | Purpose |
| --- | --- |
| `APP_URL`, `FRONTEND_URL` | Backend and frontend origins |
| `SANCTUM_STATEFUL_DOMAINS` | Origins allowed to use cookie authentication (default `localhost:5173,localhost:8000`) |
| `DB_*` | MySQL connection |
| `MAIL_*` | Mail delivery for verification and password reset (defaults to the `log` mailer) |
| `STRIPE_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe payments and webhook verification |
| `STRIPE_PREMIUM_MONTHLY_PRICE`, `STRIPE_PREMIUM_YEARLY_PRICE` | Instructor premium subscription prices |
| `STRIPE_CONNECT_ENABLED`, `STRIPE_CONNECT_COUNTRY`, `STRIPE_SETTLEMENT_HOLD_HOURS` | Instructor payouts through Stripe Connect |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | AI quiz generation and grading assistance |
 
The app runs without Stripe or OpenRouter keys. Checkout, payouts, and AI features need them.
 
## Running tests and checks
 
```bash
# Backend
cd server
php artisan test
 
# Frontend
cd client
npm run lint
npm run build
npm run preview
```
 
The production build is written to `client/dist/`.
 
## Documentation
 
Detailed guides live in [`docs/`](docs). Good starting points:
 
- [Project memory index](docs/project-memory/README.md)
- [Authentication flow](docs/project-memory/step-4-authentication.md)
- [Seeders and demo accounts](docs/project-memory/step-6-factories-and-seeders.md)
- [AI quiz generation and grading](docs/project-memory/learning-ai.md)
- [Recommendations and instructor settlements](docs/project-memory/recommendations-and-settlements.md)
- [Frontend file structure](docs/frontend-file-structure.md)
 
## Project team
 
- [@asmaa-aljazzar](https://github.com/asmaa-aljazzar)
- [@danialouty](https://github.com/danialouty)
- [@MotasemAlqam1](https://github.com/MotasemAlqam1)
- [@omar-altoom-ot](https://github.com/omar-altoom-ot)
- [@SondosNazzal04](https://github.com/SondosNazzal04)
