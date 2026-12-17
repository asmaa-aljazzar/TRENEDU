"""Run TRENEDU's backend suite on disposable MySQL and verify Sanctum in Chromium."""
import argparse
import base64
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import tempfile
import threading
import time
from urllib.error import URLError
from urllib.request import urlopen
from xml.etree import ElementTree


SERVER = Path(__file__).resolve().parents[1]
PHP_DEFAULT = r"C:\wamp64\bin\php\php8.4.15\php.exe"
MYSQL_DEFAULT = r"C:\wamp64\bin\mysql\mysql8.4.7\bin\mysqld.exe"
BROWSERS = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]

BROWSER_TEST = r"""<!doctype html>
<meta charset="utf-8">
<title>TRENEDU browser smoke test</title>
<script>
(async () => {
  const api = __API__;
  const password = 'DemoAccess2026!';
  const checks = [];

  async function request(method, path, expected, body, csrf = true) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (csrf && method !== 'GET') {
      const cookie = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='));
      if (!cookie) throw new Error('The frontend origin cannot read the CSRF cookie');
      headers['X-XSRF-TOKEN'] = decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
    }
    const response = await fetch(api + path, {
      method, headers, credentials: 'include', body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status !== expected) {
      throw new Error(method + ' ' + path + ' expected ' + expected + ', got ' + response.status);
    }
    checks.push(method + ' ' + path + ' returned ' + expected);
    const content = await response.text();
    return content ? JSON.parse(content) : null;
  }

  const login = name => request('POST', '/login', 200, {email: name + '@trenedu.test', password});
  const dashboard = '/api/student/dashboard';
  try {
    const courses = await request('GET', '/api/courses', 200);
    if (courses.data.length !== 3) throw new Error('Expected three published demo courses');
    await request('GET', dashboard, 401);
    await request('GET', '/sanctum/csrf-cookie', 204);
    await request('POST', '/login', 419, {email: 'student@trenedu.test', password}, false);
    await login('student');
    const start = await request('GET', dashboard, 200);
    const course = start.data.enrolled_courses.find(item => item.course.slug === 'demo-laravel-api-foundations');
    if (!course || course.progress.completion_percentage !== 50) throw new Error('Expected one of two lessons complete');
    const lessonsUrl = '/api/student/courses/' + course.course.id + '/lessons';
    const lessons = await request('GET', lessonsUrl, 200);
    const lastLesson = lessonsUrl + '/' + lessons.data[1].id;
    await request('GET', lastLesson, 200);
    await request('GET', lastLesson + '/tasks', 200);
    await request('PUT', lastLesson + '/progress', 200, {is_completed: true});
    const updated = await request('GET', dashboard, 200);
    const progress = updated.data.enrolled_courses.find(item => item.enrollment_id === course.enrollment_id).progress;
    if (progress.completion_percentage !== 100) throw new Error('Lesson progress did not update the dashboard');
    await request('GET', '/api/admin/dashboard', 403);
    await request('POST', '/logout', 204);
    await request('GET', dashboard, 401);

    await request('GET', '/sanctum/csrf-cookie', 204);
    await login('student.new');
    await request('GET', lessonsUrl, 403);
    await request('POST', '/api/student/courses/' + course.course.id + '/enrollments', 201, {});
    await request('GET', lessonsUrl, 200);
    await request('POST', '/logout', 204);

    await request('GET', '/sanctum/csrf-cookie', 204);
    await login('instructor');
    const instructor = await request('GET', '/api/instructor/dashboard', 200);
    if (instructor.data.totals.pending_submissions !== 1) throw new Error('Expected one pending assignment');
    await request('POST', '/logout', 204);

    await request('GET', '/sanctum/csrf-cookie', 204);
    await login('admin');
    const admin = await request('GET', '/api/admin/dashboard', 200);
    if (admin.data.platform_revenue[0]?.platform_fees !== '12.80') throw new Error('Unexpected demo platform revenue');
    await fetch('/result', {method: 'POST', body: JSON.stringify({checks})});
  } catch (error) {
    await fetch('/result', {method: 'POST', body: JSON.stringify({checks, error: String(error)})});
  }
})();
</script>
"""


def free_port():
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def run(command, env=None, timeout=180):
    subprocess.run(command, cwd=SERVER, env=env, check=True, timeout=timeout)


@contextmanager
def background(command, log, env=None):
    with log.open("wb") as output:
        process = subprocess.Popen(
            command, cwd=SERVER, env=env, stdout=output, stderr=subprocess.STDOUT,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        try:
            yield process
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=8)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait(timeout=8)


def wait_until_ready(check, process, log, timeout=35):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if process.poll() is not None:
            break
        try:
            check()
            return
        except (OSError, URLError):
            time.sleep(0.25)
    detail = log.read_text(encoding="utf-8", errors="replace")[-3500:]
    raise RuntimeError("Local process did not start:\n" + detail)


def check_mysql(port):
    with socket.create_connection(("127.0.0.1", port), timeout=0.5) as connection:
        if not connection.recv(4):
            raise OSError("MySQL has not started its connection handshake.")


def check_api(api):
    with urlopen(api + "/up", timeout=8):
        pass


def run_suite(php, env, scratch):
    report = scratch / "phpunit.xml"
    try:
        run([*php, "vendor/phpunit/phpunit/phpunit", "--log-junit", str(report), "--no-progress", "--no-results"], env, timeout=300)
    except subprocess.CalledProcessError as exc:
        if report.exists():
            for test in ElementTree.parse(report).iter("testcase"):
                for result in test:
                    if result.tag in {"error", "failure"}:
                        detail = "\n".join((result.text or "").splitlines()[:12])
                        print(f"{test.get('name')}: {detail}", flush=True)
        raise RuntimeError("The MySQL test suite failed.") from exc
    suite = ElementTree.parse(report).getroot().find("testsuite")
    if suite is not None:
        print(f"MySQL suite passed: {suite.get('tests')} tests, {suite.get('assertions')} assertions.", flush=True)


def mysql_setup(mysqld, scratch, port, password):
    data = scratch / "mysql"
    data.mkdir()
    log = scratch / "mysql.log"
    flags = [
        str(mysqld), "--no-defaults", f"--basedir={mysqld.parent.parent}",
        f"--datadir={data}", f"--log-error={log}",
    ]
    try:
        run([*flags, "--initialize-insecure"])
    except subprocess.CalledProcessError as exc:
        raise RuntimeError(log.read_text(encoding="utf-8", errors="replace")[-3500:]) from exc

    init = scratch / "init.sql"
    init.write_text(
        f"ALTER USER 'root'@'localhost' IDENTIFIED BY '{secrets.token_hex(24)}';\n"
        "CREATE DATABASE trenedu_suite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n"
        "CREATE DATABASE trenedu_smoke CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n"
        f"CREATE USER 'trenedu_verify'@'127.0.0.1' IDENTIFIED BY '{password}';\n"
        "GRANT ALL PRIVILEGES ON trenedu_suite.* TO 'trenedu_verify'@'127.0.0.1';\n"
        "GRANT ALL PRIVILEGES ON trenedu_smoke.* TO 'trenedu_verify'@'127.0.0.1';\n",
        encoding="utf-8",
    )

    return [*flags, "--bind-address=127.0.0.1", f"--port={port}", "--mysqlx=OFF", f"--init-file={init}"], log, init


def browser_server(api):
    result = {}
    finished = threading.Event()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_args):
            pass

        def do_GET(self):
            page = BROWSER_TEST.replace("__API__", json.dumps(api)).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(page)))
            self.end_headers()
            self.wfile.write(page)

        def do_POST(self):
            if self.path != "/result":
                self.send_error(404)
                return
            result.update(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            self.send_response(204)
            self.end_headers()
            finished.set()

    return ThreadingHTTPServer(("127.0.0.1", 0), Handler), result, finished


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--php", type=Path, default=Path(PHP_DEFAULT))
    parser.add_argument("--mysqld", type=Path, default=Path(MYSQL_DEFAULT))
    parser.add_argument("--browser", type=Path, default=next((path for path in BROWSERS if path.is_file()), None))
    parser.add_argument("--browser-only", action="store_true", help="Skip PHPUnit and run the browser flow.")
    parser.add_argument("--suite-only", action="store_true", help="Run PHPUnit on MySQL without launching a browser.")
    args = parser.parse_args()
    if args.browser_only and args.suite_only:
        parser.error("Choose either --browser-only or --suite-only.")
    executables = [args.php, args.mysqld] if args.suite_only else [args.php, args.mysqld, args.browser]
    for executable in executables:
        if executable is None or not executable.is_file():
            parser.error(f"Executable not found: {executable}. See --help for path overrides.")

    php = [str(args.php), "-n", "-d", f"extension_dir={args.php.parent / 'ext'}"]
    for extension in ["pdo_mysql", "pdo_sqlite", "mbstring", "curl", "fileinfo", "openssl"]:
        php.extend(["-d", f"extension={extension}"])

    with tempfile.TemporaryDirectory(prefix="trenedu-verify-", ignore_cleanup_errors=True) as directory:
        scratch = Path(directory).resolve()
        db_port, api_port = free_port(), free_port()
        api = f"http://localhost:{api_port}"
        password = secrets.token_hex(24)
        mysql_cmd, mysql_log, init = mysql_setup(args.mysqld, scratch, db_port, password)
        origin_server, result, finished = browser_server(api)
        origin = f"http://localhost:{origin_server.server_port}"
        env = os.environ.copy()
        env.update(
            APP_ENV="testing", APP_DEBUG="false", APP_URL="http://localhost:8000",
            APP_KEY="base64:" + base64.b64encode(secrets.token_bytes(32)).decode(),
            APP_CONFIG_CACHE=str(scratch / "config.php"), APP_ROUTES_CACHE=str(scratch / "routes.php"),
            DB_CONNECTION="mysql", DB_URL="", DB_HOST="127.0.0.1", DB_PORT=str(db_port),
            DB_USERNAME="trenedu_verify", DB_PASSWORD=password, DB_DATABASE="trenedu_suite",
            DB_SOCKET="", SESSION_CONNECTION="mysql", SESSION_DOMAIN="null",
            SESSION_SECURE_COOKIE="false", CACHE_STORE="array", QUEUE_CONNECTION="sync", MAIL_MAILER="array",
            BCRYPT_ROUNDS="4",
            FRONTEND_URL="http://localhost:5173", SANCTUM_STATEFUL_DOMAINS="localhost:5173,localhost:8000",
            STRIPE_KEY="", STRIPE_WEBHOOK_SECRET="", STRIPE_PREMIUM_MONTHLY_PRICE="", STRIPE_PREMIUM_YEARLY_PRICE="",
        )

        with origin_server, background(mysql_cmd, scratch / "mysql-console.log") as mysql:
            wait_until_ready(lambda: check_mysql(db_port), mysql, mysql_log)
            if args.suite_only:
                run_suite(php, env, scratch)
                return
            smoke_env = {
                **env, "APP_ENV": "local", "APP_URL": api, "FRONTEND_URL": origin,
                "SANCTUM_STATEFUL_DOMAINS": f"localhost:{origin_server.server_port},localhost:{api_port}",
                "DB_DATABASE": "trenedu_smoke", "SESSION_DRIVER": "database",
            }
            run([*php, "artisan", "migrate", "--seed", "--no-interaction"], smoke_env)
            init.unlink()
            threading.Thread(target=origin_server.serve_forever, daemon=True).start()
            try:
                api_log = scratch / "api.log"
                api_cmd = [*php, "-S", f"127.0.0.1:{api_port}", "-t", "public", "public/index.php"]
                with background(api_cmd, api_log, smoke_env) as server:
                    wait_until_ready(lambda: check_api(api), server, api_log)
                    browser_cmd = [
                        str(args.browser), "--headless=new", "--disable-gpu", "--no-first-run",
                        "--disable-background-networking", f"--user-data-dir={scratch / 'browser'}", origin,
                    ]
                    with background(browser_cmd, scratch / "browser.log") as browser:
                        deadline = time.monotonic() + 75
                        while browser.poll() is None and time.monotonic() < deadline:
                            if finished.wait(0.25):
                                break
                        if not finished.is_set():
                            detail = (scratch / "browser.log").read_text(encoding="utf-8", errors="replace")[-1800:]
                            raise RuntimeError(f"Browser smoke test did not report a result (exit: {browser.poll()}).\n{detail}")
            finally:
                origin_server.shutdown()

            for check in result["checks"]:
                print(check)
            if result.get("error"):
                raise RuntimeError(result["error"])
            print("Real browser CORS, Sanctum, role, enrollment, and progress checks passed.", flush=True)

            if not args.browser_only:
                print("Running PHPUnit against isolated MySQL.", flush=True)
                run_suite(php, env, scratch)


if __name__ == "__main__":
    main()
