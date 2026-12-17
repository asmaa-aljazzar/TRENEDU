import base64
import importlib.util
import os
import secrets
import shutil
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('verify', Path(__file__).with_name('verify-local.py'))
verify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verify)
php = [verify.PHP_DEFAULT, '-n', '-d', f'extension_dir={Path(verify.PHP_DEFAULT).parent / "ext"}']
for ext in ['pdo_sqlite', 'mbstring', 'curl', 'fileinfo', 'openssl']:
    php += ['-d', 'extension=' + ext]
with tempfile.TemporaryDirectory(prefix='trenedu-postman-', ignore_cleanup_errors=True) as directory:
    scratch = Path(directory)
    database = scratch / 'db.sqlite'
    database.touch()
    port = verify.free_port()
    url = f'http://127.0.0.1:{port}'
    env = dict(os.environ, APP_ENV='local', APP_DEBUG='false', APP_URL=url, FRONTEND_URL=url,
               APP_KEY='base64:'+base64.b64encode(secrets.token_bytes(32)).decode(),
               APP_CONFIG_CACHE=str(scratch/'config.php'), APP_ROUTES_CACHE=str(scratch/'routes.php'),
               DB_CONNECTION='sqlite', DB_DATABASE=str(database), DB_URL='', SESSION_DRIVER='database',
               SESSION_CONNECTION='sqlite', SESSION_DOMAIN='null', SESSION_SECURE_COOKIE='false',
               SANCTUM_STATEFUL_DOMAINS=f'127.0.0.1:{port}', CACHE_STORE='array', QUEUE_CONNECTION='sync',
               MAIL_MAILER='array', BCRYPT_ROUNDS='4', STRIPE_CONNECT_ENABLED='false',
               STRIPE_KEY='', OPENROUTER_API_KEY='')
    verify.run([*php, 'artisan', 'migrate', '--seed', '--no-interaction', '--quiet'], env)
    log = scratch / 'api.log'
    with verify.background([*php, '-S', f'127.0.0.1:{port}', '-t', 'public', 'public/index.php'], log, env) as server:
        verify.wait_until_ready(lambda: verify.check_api(url), server, log)
        postman = shutil.which('postman.cmd') or shutil.which('postman.exe')
        verify.run([postman, 'collection', 'run', 'tests/Postman/TRENEDU-backend.postman_collection.json',
                    '-e', 'tests/Postman/TRENEDU-local.postman_environment.json', '--env-var', 'base_url='+url,
                    '--env-var', 'frontend_url='+url, '--no-report-events', '--timeout-request', '15000'], env)
