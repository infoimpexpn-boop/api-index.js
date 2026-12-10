module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  let rawUrl = decodeURIComponent(req.url || "");
  let target = null;

  if (rawUrl.includes("url=")) {
    target = rawUrl.split("url=")[1];
  } else if (rawUrl.includes("quest=")) {
    target = rawUrl.split("quest=")[1];
  }

  if (!target || !target.startsWith("http")) {
    return res.status(400).send("Missing target URL");
  }

  if (target.startsWith("http://boomlings.com")) {
    target = target.replace("http://", "https://");
  }

  const headers = {
    "Accept": "*/*",
    "User-Agent": ""
  };

  if (req.headers["content-type"]) {
    headers["Content-Type"] = req.headers["content-type"];
  }

  let body;
  if (req.method !== "GET" && req.method !== "HEAD") {
    if (typeof req.body === "string") {
      body = req.body;
    } else if (Buffer.isBuffer(req.body)) {
      body = req.body;
    } else if (req.body && typeof req.body === "object") {
      body = new URLSearchParams(req.body).toString();
    }
  }

  try {
    const response = await fetch(target, {
      method: req.method,
      headers,
      body,
      redirect: "follow",
      signal: AbortSignal.timeout(3500)
    });

    const buf = Buffer.from(await response.arrayBuffer());
    res.status(response.status).send(buf);
  } catch (err) {
    res.status(502).send("Proxy error: " + err.message);
  }
};
