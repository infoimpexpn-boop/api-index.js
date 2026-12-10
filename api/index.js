const https = require("https");

function getRawBody(req) {
  return new Promise((resolve) => {
    if (req.body !== undefined) {
      if (typeof req.body === "string") return resolve(req.body);
      if (Buffer.isBuffer(req.body)) return resolve(req.body.toString("utf8"));
      if (typeof req.body === "object" && req.body !== null) {
        return resolve(
          Object.entries(req.body)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v ?? "")}`)
            .join("&")
        );
      }
    }
    if (req.readableEnded) return resolve("");
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", () => resolve(""));
  });
}

module.exports = async (req, res) => {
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

  const body = req.method === "POST" ? await getRawBody(req) : "";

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
