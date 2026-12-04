const { CronJob } = require("cron");
const cluster = require("cluster");
const SOCKET = require("../sockets/live_socket");
const TwoD = require("../models/two_d_model");
const Holiday = require("../models/market_holiday_model");
const { getLiveIndex } = require("./market_fetch");
const { TZ_MM, todayKey, clockTime, secondsOfDay, holidayKey } = require("../utils/time");

// Same schedule as before (Myanmar time, Mon-Fri)
const CRON = {
  ROUND_1_START: "58 29 9 * * 1-5",
  ROUND_1_END: "58 00 12 * * 1-5",
  ROUND_2_START: "58 59 13 * * 1-5",
  ROUND_2_END: "05 30 16 * * 1-5",
  POLL: "*/4 * * * * *",
};
// 13:00 MMT sits between round 1 end (12:01) and round 2 start (14:00)
// const ROUND_2_FROM_SECONDS = 13 * 3600;
const ROUND_2_FROM_SECONDS = 13 * 3600 + 30 * 60;

// Used only when creating today's record and the source is down
const FALLBACK = {
  round_1: { set: "1539.84", value: "28996.42" },
  round_2: { set: "1550.85", value: "68382.81" },
};

class LiveJob {
  constructor() {
    // cron jobs must run on ONE worker only
    this.isMainWorker = cluster.worker ? cluster.worker.id === 1 : true;
    this.workerId = cluster.worker ? cluster.worker.id : "master";
    this.confirmed = true; // true = not inside a live session
    this.busy = false;
    this.jobs = [];
    this.poll = null;
  }

  currentRound() {
    return secondsOfDay() >= ROUND_2_FROM_SECONDS ? "round_2" : "round_1";
  }

  async isHoliday() {
    return (await Holiday.findOne({ date: holidayKey() }).lean()) !== null;
  }

  // Writes today's record (create or update) and returns the payload that is pushed to clients.
  async saveSnapshot(isRunning, timeText) {
    const live = await getLiveIndex(); // null if source is down
    const date = todayKey();
    const round = this.currentRound();
    const existing = await TwoD.findOne({ date }).lean();

    const data = {
      update_desc: `Updated：${date} ${timeText}`,
      date,
      current_state: round,
      is_running: isRunning,
    };

    if (existing) {
      Object.assign(data, {
        tw_1: existing.tw_1, tw_2: existing.tw_2,
        round_1: existing.round_1, round_2: existing.round_2,
        of_9_30: existing.of_9_30, of_2_00: existing.of_2_00,
      });
      // source down -> keep the last stored numbers instead of overwriting with fake ones
      if (live) data[round] = { set: live.set, value: live.value };
      await TwoD.findByIdAndUpdate(existing._id, data);
    } else {
      const empty = { set: null, value: null };
      data.round_1 = round === "round_1" ? live || FALLBACK.round_1 : empty;
      data.round_2 = round === "round_2" ? live || FALLBACK.round_2 : empty;
      data.of_9_30 = { modern: null, internet: null };
      data.of_2_00 = { modern: null, internet: null };
      await TwoD.create(data);
    }
    return data;
  }

  async tick() {
    if (this.confirmed || this.busy) return;
    this.busy = true;
    try {
      const data = await this.saveSnapshot(true, clockTime());
      if (!this.confirmed && SOCKET.isReady()) SOCKET.emitLive(data);
    } catch (err) {
      console.error(`Worker ${this.workerId}: live tick failed -`, err.message);
    } finally {
      this.busy = false;
    }
  }

  schedule(name, expr, handler) {
    this.jobs.push([name, new CronJob(expr, handler, null, false, TZ_MM)]);
  }

  sessionStart(label) {
    return async () => {
      try {
        if (await this.isHoliday()) return console.log(`Holiday: skipping ${label} start`);
        console.log(`${label} started`);
        this.confirmed = false;
        this.poll.start();
      } catch (err) {
        console.error(`${label} start error -`, err.message);
      }
    };
  }


  // syncCurrentSessionState() {
  //   const sec = secondsOfDay();
  //   const inRound1 = sec >= (9 * 3600 + 29 * 60 + 58) && sec <= (12 * 3600 + 58);
  //   const inRound2 = sec >= (13 * 3600 + 59 * 60 + 58) && sec <= (16 * 3600 + 30 * 60 + 5);
  //   if (inRound1 || inRound2) {
  //     this.confirmed = false;
  //     this.poll.start();
  //     console.log(`Worker ${this.workerId}: resumed active live polling`);
  //   }
  // }

    async syncCurrentSessionState() {
    const weekday = new Date().toLocaleDateString("en-US", { timeZone: TZ_MM, weekday: "short" });
    if (weekday === "Sat" || weekday === "Sun") return;
    if (await this.isHoliday()) return;
    const sec = secondsOfDay();
    const inRound1 = sec >= (9 * 3600 + 29 * 60 + 58) && sec <= (12 * 3600 + 58);
    const inRound2 = sec >= (13 * 3600 + 59 * 60 + 58) && sec <= (16 * 3600 + 30 * 60 + 5);
    if (inRound1 || inRound2) {
      this.confirmed = false;
      this.poll.start();
      console.log(`Worker ${this.workerId}: resumed active live polling`);
    }
  }

  // sessionEnd(label, timeText) {
  //   return async () => {
  //     try {
  //       if (await this.isHoliday()) return console.log(`Holiday: skipping ${label} end`);
  //       console.log(`${label} ended`);
  //       this.poll.stop();
  //       this.confirmed = true;
  //       const data = await this.saveSnapshot(true, timeText);
  //       if (SOCKET.isReady()) SOCKET.emitLive(data);
  //     } catch (err) {
  //       console.error(`${label} end error -`, err.message);
  //     }
  //   };
  // }

  // sessionEnd(label, timeText) {
  //   return async () => {
  //     try {
  //       if (await this.isHoliday()) return console.log(`Holiday: skipping ${label} end`);
  //       console.log(`${label} ended`);
  //       this.poll.stop();
  //       this.confirmed = true;
  //       const data = await this.saveSnapshot(false, timeText);
  //       if (SOCKET.isReady()) SOCKET.emitLive(data);
  //     } catch (err) {
  //       console.error(`${label} end error -`, err.message);
  //     }
  //   };
  // }

  sessionEnd(label, timeText, autoStop) {
    return async () => {
      try {
        if (await this.isHoliday()) return console.log(`Holiday: skipping ${label} end`);
        console.log(`${label} ended`);
        this.poll.stop();
        this.confirmed = true;
        const data = await this.saveSnapshot(!autoStop, timeText);
        if (SOCKET.isReady()) SOCKET.emitLive(data);
      } catch (err) {
        console.error(`${label} end error -`, err.message);
      }
    };
  }

  start() {
    if (!this.isMainWorker) return;
    this.poll = new CronJob(CRON.POLL, () => this.tick(), null, false, TZ_MM);
    this.schedule("round1Start", CRON.ROUND_1_START, this.sessionStart("Round 1"));
    // this.schedule("round1End", CRON.ROUND_1_END, this.sessionEnd("Round 1", "12:01:00 PM"));
    this.schedule("round1End", CRON.ROUND_1_END, this.sessionEnd("Round 1", "12:01:00 PM", false));
    this.schedule("round2Start", CRON.ROUND_2_START, this.sessionStart("Round 2"));
    // this.schedule("round2End", CRON.ROUND_2_END, this.sessionEnd("Round 2", "04:30:13 PM"));
    this.schedule("round2End", CRON.ROUND_2_END, this.sessionEnd("Round 2", "04:30:13 PM", true));
    this.jobs.forEach(([, job]) => job.start());
    // this.syncCurrentSessionState();
        this.syncCurrentSessionState().catch((e) => console.error("resume check failed -", e.message));
    console.log(`Worker ${this.workerId}: live jobs started`);
  }

  async shutdown() {
    this.poll?.stop();
    this.jobs.forEach(([, job]) => job.stop());
  }
}

const manager = new LiveJob();
module.exports = {
  start: () => manager.start(),
  shutdown: () => manager.shutdown(),
  jobManager: manager,
};
