const { load, config } = require("./src/config/env");
load();

const http = require("http");
const cluster = require("cluster");
const socketIO = require("socket.io");
const mongoose = require("mongoose");
const app = require("./src/app");
const connectDB = require("./src/config/db");
const SOCKET = require("./src/sockets/live_socket");
const liveJob = require("./src/services/live_job");

const workerId = cluster.worker ? cluster.worker.id : "master";
const server = http.createServer(app);

async function setupRedisAdapter(io) {
  try {
    const { createAdapter } = require("@socket.io/redis-adapter");
    const { createClient } = require("redis");
    const pubClient = createClient({
      socket: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        reconnectStrategy: (n) => (n > 3 ? false : Math.min(n * 50, 500)),
      },
    });
    const subClient = pubClient.duplicate();
    pubClient.on("error", (e) => console.error(`Worker ${workerId}: redis pub -`, e.message));
    subClient.on("error", (e) => console.error(`Worker ${workerId}: redis sub -`, e.message));
    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
    process.on("SIGTERM", async () => { await pubClient.quit(); await subClient.quit(); });
    return true;
  } catch (err) {
    console.warn(`Worker ${workerId}: Redis unavailable, running without adapter`);
    return false;
  }
}

async function startWorker() {
  await connectDB();

  const origins = config.corsOrigins;
  const io = socketIO(server, {
    cors: { origin: origins.length ? origins : "*", methods: ["GET", "POST"], credentials: false },
    transports: ["websocket", "polling"],
    allowEIO3: true,
    pingTimeout: 60000,
    pingInterval: 25000,
    connectTimeout: 45000,
    maxHttpBufferSize: 1e4, // clients never need to send big payloads
    serveClient: false,
    cookie: false,
  });

  await setupRedisAdapter(io);
  io.engine.on("connection_error", (err) =>
    console.error(`Worker ${workerId}: engine.io connection error -`, err.message));

  await SOCKET.initialize(io);
  liveJob.start();

  if (cluster.worker) {
    // connections are handed over by the master (sticky sessions)
    process.on("message", (message, connection) => {
      if (message === "sticky-session:connection") {
        server.emit("connection", connection);
        connection.resume();
      }
    });
    console.log(`Worker ${workerId} (PID ${process.pid}) ready`);
  } else {
    // standalone mode (npm run dev): no master, listen directly
    server.listen(config.port, () => console.log(`Dev server on :${config.port}`));
  }

  server.on("error", (e) => console.error(`Worker ${workerId}: server error -`, e));

  const shutdown = () => {
    server.close(async () => {
      try {
        await SOCKET.cleanup();
        await liveJob.shutdown();
        await mongoose.connection.close();
      } finally {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

process.on("unhandledRejection", (err) => console.error("unhandledRejection:", err));
startWorker().catch((err) => {
  console.error(`Worker ${workerId}: failed to start -`, err);
  process.exit(1);
});
