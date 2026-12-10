const https = require("https");

module.exports = (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const rawUrl = decodeURIComponent(req.url || "");
  let target = rawUrl.includes("url=") ? rawUrl.split("url=")[1] : null;
  if (!target || !target.startsWith("http")) {
    return res.status(400).send("Missing target URL");
  }

  target = target.replace("http://boomlings.com", "https://boomlings.com");

  const reqChunks = [];
  req.on("data", (chunk) => reqChunks.push(chunk));
  req.on("end", () => {
    let body = Buffer.concat(reqChunks);
    if (body.length === 0 && req.body) {
      if (typeof req.body === "string") body = Buffer.from(req.body);
      else if (Buffer.isBuffer(req.body)) body = req.body;
      else body = Buffer.from(new URLSearchParams(req.body).toString());
    }

    const options = {
      method: req.method,
      headers: {
        "Content-Type": req.headers["content-type"] || "application/x-www-form-urlencoded",
        "Content-Length": body.length,
        "Accept": "*/*",
        "User-Agent": ""
      }
    };

    const proxyReq = https.request(target, options, (proxyRes) => {
      const chunks = [];
      proxyRes.on("data", (d) => chunks.push(d));
      proxyRes.on("end", () => {
        res.status(proxyRes.statusCode).send(Buffer.concat(chunks));
      });
    });

    proxyReq.on("error", (err) => {
      res.status(502).send("Proxy error: " + err.message);
    });

    if (body.length > 0) proxyReq.write(body);
    proxyReq.end();
  });
};

module.exports.config = {
  api: {
    bodyParser: false
  }
};
