import { execSync } from 'node:child_process';
import { loadEnv } from 'vite';

// Aplica las migraciones pendientes en la base de datos de pruebas.
// Cada archivo de pruebas vacía las tablas con limpiarBD() antes de empezar.
export default function setup() {
  const fileEnv = loadEnv('test', process.cwd(), '');
  const url =
    process.env.DATABASE_URL_TEST ??
    fileEnv.DATABASE_URL_TEST ??
    'postgresql://labcontrol:labcontrol@localhost:5432/labcontrol_test?schema=public';
  if (!url.includes('test')) {
    throw new Error('DATABASE_URL_TEST debe apuntar a una base de datos de pruebas (su nombre debe contener "test")');
  }
  execSync('npx prisma migrate deploy', {
    stdio: 'ignore',
    env: { ...process.env, DATABASE_URL: url },
  });
}
