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

  let body = "";
  if (req.method === "POST" && req.body) {
    if (typeof req.body === "string") {
      body = req.body;
    } else if (Buffer.isBuffer(req.body)) {
      body = req.body.toString("utf8");
    } else if (typeof req.body === "object") {
      body = Object.entries(req.body)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v ?? "")}`)
        .join("&");
    }
  }

  const options = {
    method: req.method,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Content-Length": Buffer.byteLength(body),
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

  if (body) proxyReq.write(body);
  proxyReq.end();
};
