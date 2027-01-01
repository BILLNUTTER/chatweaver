
import express from 'express';
import app from './server/src/app.js';

// Vercel uses this exported Express application
// instead of starting a persistent local server.
export default app;
