
import 'dotenv/config';

import app from './app.js';
import { config } from './config.js';
import { connectDb } from './lib/db.js';
import { startCleanupJob } from './jobs/cleanup.js';
import { imagekitEnabled } from './lib/imagekit.js';
import { emailEnabled } from './lib/mailer.js';

try {
  await connectDb();
} catch (err) {
  console.error(`\n[startup] Could not connect to MongoDB: ${err.message}\n`);
  process.exit(1);
}

startCleanupJob();

app.listen(config.port, () => {
  console.log(`ChatWeaver running at http://localhost:${config.port}`);
  console.log(`  email:    ${emailEnabled ? 'SMTP enabled' : 'SMTP not configured (codes are printed here)'}`);
  console.log(`  images:   ${imagekitEnabled ? 'ImageKit' : 'ImageKit not configured (images fall back to MongoDB)'}`);
  console.log(`  admin:    ${config.admin.username ? 'enabled at /admin' : 'not configured'}`);
});
