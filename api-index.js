export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  const target = req.query.url;
  if (!target) return res.status(400).send("Missing target URL");

  const body = req.method === "POST"
    ? (typeof req.body === "string" ? req.body : new URLSearchParams(req.body).toString())
    : undefined;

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
}
