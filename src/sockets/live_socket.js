const cluster = require("cluster");
const TwoD = require("../models/two_d_model");

// Namespace + event names are unchanged so existing app builds keep working.
const NAMESPACE = "/socket";
const EVENT = { CONNECTION: "connection", LIVE: "live" };
const CACHE_MS = 3000;

// Read-only live feed: the server pushes, clients cannot send anything
// (chat / ban / init events were removed along with the chat feature).
class LiveSocket {
  constructor() {
    this.nsp = null;
    this.ready = false;
    this.workerId = cluster.worker ? cluster.worker.id : "master";
    this.cache = { at: 0, value: null };
  }

  async initialize(io) {
    this.nsp = io.of(NAMESPACE);
    this.nsp.on(EVENT.CONNECTION, (socket) => this.onConnect(socket));
    this.ready = true;
    console.log(`Worker ${this.workerId}: live socket ready on ${NAMESPACE}`);
  }

  // new connections get the latest record; cached so a reconnect storm
  // does not turn into a DB query storm
  async latest() {
    if (Date.now() - this.cache.at < CACHE_MS) return this.cache.value;
    const [doc] = await TwoD.find().sort({ createdAt: -1 }).limit(1).lean();
    this.cache = { at: Date.now(), value: doc };
    return doc;
  }

  async onConnect(socket) {
    try {
      socket.emit(EVENT.LIVE, await this.latest());
    } catch (err) {
      console.error(`Worker ${this.workerId}: initial live emit failed -`, err.message);
    }
  }

  emitLive(data) {
    if (!this.ready) return;
    this.cache.at = 0; // next new connection reads fresh data
    this.nsp.emit(EVENT.LIVE, data);
  }

  isReady() { return this.ready; }

  async cleanup() { this.ready = false; this.nsp = null; }
}

module.exports = new LiveSocket();
