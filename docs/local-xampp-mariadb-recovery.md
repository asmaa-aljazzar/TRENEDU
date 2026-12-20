# Local XAMPP MariaDB recovery

On 2026-12-20 MariaDB 10.4.32 aborted during startup with `Incorrect file format 'db'` when opening the `mysql.db` privilege table. The bundled copy passed a read-only Aria integrity check on a temporary copy.

The full XAMPP data directory was backed up at `C:\xampp\mysql\data-before-db-repair-20261220-074105`. The three saved table files were hash-verified before replacing `mysql/db.frm`, `mysql/db.MAI`, and `mysql/db.MAD` from the bundled backup. The backend source and configuration were left in place.

MariaDB was started using XAMPP's `my.ini`. A TCP connection to `127.0.0.1:3306` returned the server version, database list, and a successful `SELECT 1`. To repeat the SQL check in PowerShell, run:

```powershell
& 'C:\xampp\mysql\bin\mysql.exe' --no-defaults --protocol=TCP -h 127.0.0.1 -P 3306 -u root -e 'SELECT 1;'
```

Laravel's local configuration points to the `trenedu` schema, which was absent from the server's database list. Restoring or initializing that schema remains open. Custom database-level grants from the damaged table may need to be recreated.
