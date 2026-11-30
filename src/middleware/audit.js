// Logs every state-changing admin request (who / what / from where). No bodies, no tokens.
module.exports = (req, res, next) => {
  if (req.method === "GET") return next();
  res.on("finish", () => {
    console.log(
      JSON.stringify({
        t: new Date().toISOString(),
        audit: true,
        admin: req.admin ? String(req.admin._id) : null,
        method: req.method,
        path: req.originalUrl.split("?")[0],
        status: res.statusCode,
        ip: req.ip,
      })
    );
  });
  next();
};
