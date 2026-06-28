import express from "express";
import cors from "cors";
import { callAgent } from "./agent.js";
import { getOriginalDocumentTitles } from "./originals.js";

const app = express();

app.use(express.json());
app.use(express.static("public"));
app.use(cors());

app.get("/api/documents", async (req, res) => {
  try {
    const documents = await getOriginalDocumentTitles();
    res.json(documents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load documents." });
  }
});

app.post("/api/chat", async (req, res) => {
  const { prompt, userId } = req.body;

  try {
    const result = await callAgent(userId, prompt);
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to generate a response." });
  }
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
