const express = require("express");

// All routes live here and take the db pool as an argument, so tests can pass a fake.
function createApp(pool) {
  const app = express();
  app.use(express.json());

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

  return app;
}

module.exports = { createApp };
