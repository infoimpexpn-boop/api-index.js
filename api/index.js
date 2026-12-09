module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const target = req.query.url;
  if (!target) return res.status(400).send("Missing target URL");

  let body;
  if (req.method === "POST") {
    if (typeof req.body === "string") {
      body = req.body;
    } else if (Buffer.isBuffer(req.body)) {
      body = req.body;
    } else if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
      body = new URLSearchParams(req.body).toString();
    } else {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      body = chunks.length ? Buffer.concat(chunks) : undefined;
    }
  }

  const r = await fetch(target, {
    method: req.method,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": ""
    },
    body
  });

  const buf = Buffer.from(await r.arrayBuffer());
  res.status(r.status).send(buf);
};
