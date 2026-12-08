import { defineConfig, loadEnv } from 'vite';

// Las pruebas usan una base de datos separada (DATABASE_URL_TEST) que se
// reinicia antes de cada corrida. Nunca se usa la base de desarrollo.
const fileEnv = loadEnv('test', process.cwd(), '');
const testDbUrl =
  process.env.DATABASE_URL_TEST ??
  fileEnv.DATABASE_URL_TEST ??
  'postgresql://labcontrol:labcontrol@localhost:5432/labcontrol_test?schema=public';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: './tests/globalSetup.js',
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: testDbUrl,
      JWT_SECRET: 'secreto-solo-para-pruebas',
      JWT_EXPIRES_IN: '1h',
    },
  },
});
