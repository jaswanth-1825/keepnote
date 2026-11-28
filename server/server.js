require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/notes", require("./src/routes/notes"));

app.use((_req, res) => res.status(404).json({ message: "Not found" }));

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`KeepNote API running on http://localhost:${port}`));
