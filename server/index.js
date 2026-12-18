import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import multer from "multer";
import { getMetrics } from "./image_score/metrics.js";
import { askVision } from "./image_score/vision.js";
import { score } from "./image_score/score.js";

const app = express();
app.use(cors());

const upload = multer({
  storage: multer.memoryStorage(), //files saves in-memory
  limits: { fileSize: 10 * 1024 * 1024 }, //size of the file
  fileFilter: (_, f, cb) =>
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(f.mimetype)), //restrict the file format
});

app.post("/api/analyze", upload.array("photos", 3), async (req, res) => {
  try {
    if (!req.files?.length)
      return res.status(400).json({ error: "Upload a JPG, PNG or WebP image." });

    const results = await Promise.all(
      req.files.map(async (file, i) => {
        const [m, v] = await Promise.all([
          getMetrics(file.buffer), //maths on pixels
          askVision(file.buffer), //AI understanding
        ]);
        return { index: i, name: file.originalname, ...score(m, v) }; //m=math result , v = ai result
      })
    );

    const ranked = [...results]
      .sort((a, b) => b.rating - a.rating)
      .map((r, i) => ({ ...r, rank: i + 1 }));

    res.json({ results: ranked });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Analysis failed. Please try again." });
  }
});

app.listen(3001, () => console.log("API on :3001"));