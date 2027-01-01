
import app from '../server/src/app.js';
import { connectDb } from '../server/src/lib/db.js';

export default async function handler(req, res) {
  try {
    await connectDb();
    return app(req, res);
  } catch (err) {
    console.error('[VERCEL DATABASE ERROR]', {
      message: err.message,
      name: err.name,
      code: err.code,
      codeName: err.codeName
    });

    return res.status(503).json({
      error: 'Database connection unavailable.',
      reason: err.message,
      code: err.code || null
    });
  }
}
