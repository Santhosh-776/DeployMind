import express from 'express';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    message: 'Hello from DeployMind Target App! 🚀',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development',
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Target app running on port ${PORT}`);
});
