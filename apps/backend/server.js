const { Pool } = require("pg");
const { createApp } = require("./app");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "app",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "app",
});

// An idle client can lose its connection when the DB restarts; without a handler Node exits.
pool.on("error", (err) => console.error("idle db client error:", err.message));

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
  const server = createApp(pool).listen(port, () => console.log(`listening on ${port}`));

  // Kubernetes sends SIGTERM on shutdown: finish in-flight requests, then exit.
  process.on("SIGTERM", () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
