// const fs = require("fs");
// const path = require("path");
// const { HttpError } = require("./response");

// // The service-account key is read from OUTSIDE src/ (see .env.example), lazily,
// // so the API still starts when push is not configured yet.
// const DEFAULT_KEY_FILE = path.join(__dirname, "..", "..", "secrets", "firebase-service-account.json");

// let messagingInstance = null;

// const loadCredentials = () => {
//   if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
//     return JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString("utf8"));
//   }
//   const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || DEFAULT_KEY_FILE;
//   if (!fs.existsSync(file)) return null;
//   return JSON.parse(fs.readFileSync(file, "utf8"));
// };

// const getMessaging = () => {
//   if (messagingInstance) return messagingInstance;

//   let credentials;
//   try {
//     credentials = loadCredentials();
//   } catch (err) {
//     console.error("[fcm] cannot read service account:", err.message);
//     throw new HttpError("push notification is not configured (service account unreadable)", 503);
//   }
//   if (!credentials) {
//     throw new HttpError("push notification is not configured (service account file missing)", 503);
//   }

//   let admin;
//   try {
//     admin = require("firebase-admin");
//   } catch (err) {
//     throw new HttpError("push notification is not available (firebase-admin is not installed)", 503);
//   }
//   const app = admin.apps.length ? admin.app() : admin.initializeApp({ credential: admin.credential.cert(credentials) });
//   messagingInstance = admin.messaging(app);
//   return messagingInstance;
// };

// // Pure function (no network) so it can be tested. FCM requires every `data` value to be a string.
// const buildMessage = ({ topic, title, body, imageUrl, data = {}, badge = 1 }) => {
//   const extra = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]));
//   return {
//     topic,
//     notification: { title, body, ...(imageUrl ? { imageUrl } : {}) },
//     data: { image: imageUrl || "", picture: imageUrl || "", ...extra }, // read by the Flutter app
//     android: {
//       priority: "high",
//       notification: {
//         priority: "high",
//         channelId: "high_importance_channel",
//         sound: "default",
//         clickAction: "FLUTTER_NOTIFICATION_CLICK",
//         ...(imageUrl ? { imageUrl } : {}),
//       },
//     },
//     apns: {
//       headers: { "apns-priority": "10" },
//       payload: { aps: { sound: "default", badge, "mutable-content": 1 } },
//       ...(imageUrl ? { fcmOptions: { imageUrl } } : {}), // iOS rich image
//     },
//     webpush: { headers: { Urgency: "high" } },
//   };
// };

// const sendToTopic = async (args) => {
//   const messaging = getMessaging();
//   try {
//     return await messaging.send(buildMessage(args));
//   } catch (err) {
//     console.error("[fcm] send failed:", err.code, err.message); // details stay in the server log
//     const code = err.code || "";
//     if (code === "messaging/invalid-argument") throw new HttpError("notification was rejected as invalid", 422);
//     if (code.includes("auth") || code.includes("credential") || code.includes("permission")) {
//       throw new HttpError("push service credentials were rejected", 502);
//     }
//     throw new HttpError("push service error, try again later", 502);
//   }
// };

// module.exports = { sendToTopic, buildMessage };




const fs = require("fs");
const path = require("path");
const { HttpError } = require("./response");

// The service-account key is read from OUTSIDE src/ (see .env.example), lazily,
// so the API still starts when push is not configured yet.
const DEFAULT_KEY_FILE = path.join(__dirname, "..", "..", "secrets", "firebase-service-account.json");

let messagingInstance = null;

const loadCredentials = () => {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
    return JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString("utf8"));
  }
  const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || DEFAULT_KEY_FILE;
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
};

const getMessaging = () => {
  if (messagingInstance) return messagingInstance;

  let credentials;
  try {
    credentials = loadCredentials();
  } catch (err) {
    console.error("[fcm] cannot read service account:", err.message);
    throw new HttpError("push notification is not configured (service account unreadable)", 503);
  }
  if (!credentials) {
    throw new HttpError("push notification is not configured (service account file missing)", 503);
  }

  // Modular API: works in firebase-admin 11, 12, 13 and 14
  // (the old `admin.apps` / `admin.messaging()` style was removed in v14).
  let appApi, messagingApi;
  try {
    appApi = require("firebase-admin/app");
    messagingApi = require("firebase-admin/messaging");
  } catch (err) {
    console.error("[fcm] cannot load firebase-admin:", err.message);
    throw new HttpError("push notification is not available (firebase-admin could not be loaded)", 503);
  }
  const app = appApi.getApps().length
    ? appApi.getApps()[0]
    : appApi.initializeApp({ credential: appApi.cert(credentials) });
  messagingInstance = messagingApi.getMessaging(app);
  return messagingInstance;
};

// Pure function (no network) so it can be tested. FCM requires every `data` value to be a string.
const buildMessage = ({ topic, title, body, imageUrl, data = {}, badge = 1 }) => {
  const extra = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]));
  return {
    topic,
    notification: { title, body, ...(imageUrl ? { imageUrl } : {}) },
    data: { image: imageUrl || "", picture: imageUrl || "", ...extra }, // read by the Flutter app
    android: {
      priority: "high",
      notification: {
        priority: "high",
        channelId: "high_importance_channel",
        sound: "default",
        clickAction: "FLUTTER_NOTIFICATION_CLICK",
        ...(imageUrl ? { imageUrl } : {}),
      },
    },
    apns: {
      headers: { "apns-priority": "10" },
      payload: { aps: { sound: "default", badge, "mutable-content": 1 } },
      ...(imageUrl ? { fcmOptions: { imageUrl } } : {}), // iOS rich image
    },
    webpush: { headers: { Urgency: "high" } },
  };
};

const sendToTopic = async (args) => {
  const messaging = getMessaging();
  try {
    return await messaging.send(buildMessage(args));
  } catch (err) {
    console.error("[fcm] send failed:", err.code, err.message); // details stay in the server log
    const code = err.code || "";
    if (code === "messaging/invalid-argument") throw new HttpError("notification was rejected as invalid", 422);
    if (code.includes("auth") || code.includes("credential") || code.includes("permission")) {
      throw new HttpError("push service credentials were rejected", 502);
    }
    throw new HttpError("push service error, try again later", 502);
  }
};

module.exports = { sendToTopic, buildMessage };