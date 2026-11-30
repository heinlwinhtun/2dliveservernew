// Production entry:  node cluster.js   (sticky sessions + Redis adapter)
const { load, config } = require("./src/config/env");
const cluster = require("cluster");
const os = require("os");
const net = require("net");
const farmhash = require("farmhash");

if (cluster.isPrimary) {
  load(); // fail fast here, otherwise workers would crash-loop on bad config

  const workers = [];
  const fork = () => {
    const w = cluster.fork();
    workers.push(w);
    return w;
  };
  for (let i = 0; i < os.cpus().length; i++) fork();

  // Same client IP -> same worker (Socket.IO long-polling needs this)
  const server = net.createServer({ pauseOnConnect: true }, (connection) => {
    const ip = connection.remoteAddress || "127.0.0.1";
    const worker = workers[farmhash.hash32(ip) % workers.length];
    if (worker && !worker.isDead()) worker.send("sticky-session:connection", connection);
    else connection.destroy();
  });
  server.listen(config.port, () => console.log(`Listening on :${config.port}`));

  cluster.on("exit", (worker) => {
    if (worker.exitedAfterDisconnect) return;
    const i = workers.findIndex((w) => w.id === worker.id);
    // small delay so a crashing worker cannot spin the CPU
    setTimeout(() => {
      const nw = cluster.fork();
      if (i !== -1) workers[i] = nw;
      else workers.push(nw);
    }, 1000);
  });

  const shutdown = () => {
    server.close();
    workers.forEach((w) => !w.isDead() && w.disconnect());
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
} else {
  require("./index.js");
}
