import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './interfaces/app.js';

async function bootstrap() {
  await connectDatabase();
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`LMS API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start LMS API:', error);
  process.exit(1);
});
