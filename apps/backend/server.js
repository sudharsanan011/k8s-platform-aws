const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "app",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "app",
});

// An idle client can lose its connection when the DB restarts; without a handler Node exits.
pool.on("error", (err) => console.error("idle db client error:", err.message));

// Liveness: the process is up. Never checks dependencies.
app.get("/healthz", (_req, res) => res.send("ok"));

// Readiness: can we serve traffic? Needs the database.
app.get("/readyz", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.send("ready");
  } catch {
    res.status(503).send("db not ready");
  }
});

app.get("/api/items", async (_req, res) => {
  const { rows } = await pool.query(
    "SELECT id, text, created_at FROM items ORDER BY id DESC LIMIT 50"
  );
  res.json(rows);
});

app.post("/api/items", async (req, res) => {
  const text = String((req.body && req.body.text) || "").trim();
  if (!text || text.length > 200) {
    return res.status(400).json({ error: "text required, max 200 chars" });
  }
  const { rows } = await pool.query(
    "INSERT INTO items(text) VALUES($1) RETURNING id, text, created_at",
    [text]
  );
  res.status(201).json(rows[0]);
});

async function init() {
  await pool.query(
    "CREATE TABLE IF NOT EXISTS items (id SERIAL PRIMARY KEY, text TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now())"
  );
}

async function start() {
  for (let i = 0; ; i++) {
    try {
      await init();
      break;
    } catch (err) {
      if (i >= 29) throw err;
      console.log("waiting for database...");
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => console.log(`listening on ${port}`));

  // Kubernetes sends SIGTERM on shutdown: finish in-flight requests, then exit.
  process.on("SIGTERM", () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
