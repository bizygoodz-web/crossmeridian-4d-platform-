
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

if (!process.env.DATABASE_URL) {
  console.warn("Warning: DATABASE_URL is not set in environment variables.");
}

const pool = process.env.DATABASE_URL
  ? new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    })
  : null;

// Root status route
app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "crossmeridian-api",
    endpoints: [
      "/api/health",
      "/api/properties",
      "/api/properties/:slug/4d",
      "/api/units/:unitId/viewpoints",
      "/api/tour-requests"
    ]
  });
});

// Health & database check
app.get("/api/health", async (_req, res) => {
  try {
    if (!pool) {
      return res.status(500).json({ ok: false, error: "DATABASE_URL is not configured" });
    }
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "crossmeridian-api" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// List all properties
app.get("/api/properties", async (_req, res) => {
  try {
    if (!pool) {
      return res.status(500).json({ error: "Database connection not configured" });
    }
    const { rows } = await pool.query(
      "SELECT * FROM properties ORDER BY created_at ASC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get property details, 4D timeline phases, and units by slug
app.get("/api/properties/:slug/4d", async (req, res) => {
  try {
    if (!pool) {
      return res.status(500).json({ error: "Database connection not configured" });
    }

    const { slug } = req.params;
    const propRes = await pool.query(
      "SELECT * FROM properties WHERE slug = $1",
      [slug]
    );

    if (propRes.rows.length === 0) {
      return res.status(404).json({ error: "Property not found" });
    }

    const property = propRes.rows[0];

    const [phasesRes, unitsRes] = await Promise.all([
      pool.query(
        "SELECT * FROM timeline_phases WHERE property_id = $1 ORDER BY phase_order ASC",
        [property.id]
      ),
      pool.query(
        "SELECT * FROM units WHERE property_id = $1 ORDER BY floor_number ASC, unit_code ASC",
        [property.id]
      )
    ]);

    res.json({
      property,
      phases: phasesRes.rows,
      units: unitsRes.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get camera viewpoints / rooms for a specific unit
app.get("/api/units/:unitId/viewpoints", async (req, res) => {
  try {
    if (!pool) {
      return res.status(500).json({ error: "Database connection not configured" });
    }

    const { unitId } = req.params;
    const { rows } = await pool.query(
      "SELECT * FROM unit_viewpoints WHERE unit_id = $1 ORDER BY view_order ASC",
      [unitId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a tour or live 3D walkthrough booking request
app.post("/api/tour-requests", async (req, res) => {
  try {
    if (!pool) {
      return res.status(500).json({ error: "Database connection not configured" });
    }

    const { client_id, unit_id, preferred_date, tour_mode, notes } = req.body;

    if (!client_id || !unit_id || !preferred_date || !tour_mode) {
      return res.status(400).json({
        error: "client_id, unit_id, preferred_date, and tour_mode are required"
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO tour_requests (client_id, unit_id, preferred_date, tour_mode, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [client_id, unit_id, preferred_date, tour_mode, notes || null]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Crossmeridian API running on port ${PORT}`);
});
