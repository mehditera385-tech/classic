import 'dotenv/config';
import { resolve } from 'node:path';
import { initialize, SetupError } from './bootstrap';

initialize(process.cwd(), process.argv.includes('--renew-owner'), resolve('deploy','migrations')).catch(e => {
  console.error(e instanceof SetupError ? e.message : 'نصب انجام نشد. اتصال و مجوزهای پایگاه دادهٔ اختصاصی را بررسی کنید.');
  process.exitCode = 1;
});
