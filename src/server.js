const env = require('./config/env');
const { connectDatabase } = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await connectDatabase();
    console.log('Connected to MongoDB');

    const server = app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
      console.log(`Swagger UI available at http://localhost:${env.port}/api-docs`);
    });

    const shutdown = () => {
      console.log('Shutting down gracefully...');
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
