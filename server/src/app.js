import cors from 'cors';
import express from 'express';
import config from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import readingRoutes from './routes/readingRoutes.js';
import { AppError } from './utils/AppError.js';

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/readings', readingRoutes);

app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Route not found.'));
});

app.use(errorHandler);

export default app;
