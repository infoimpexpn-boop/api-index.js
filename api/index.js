module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const target = req.query.url;
  if (!target) return res.status(400).send("Missing target URL");

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const rawBody = chunks.length ? Buffer.concat(chunks) : undefined;

  const r = await fetch(target, {
    method: req.method,
    headers: {
      "Content-Type": req.headers["content-type"] || "application/x-www-form-urlencoded",
      "User-Agent": ""
    },
    body: req.method === "POST" ? rawBody : undefined
  });

  const buf = Buffer.from(await r.arrayBuffer());
  res.status(r.status).send(buf);
};

module.exports.config = {
  api: {
    bodyParser: false
  }
};
