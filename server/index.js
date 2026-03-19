const express = require("express");
const cors = require("cors");
const fs = require("fs");
require("dotenv").config();
const axios = require("axios");

const app = express();
app.use(cors());
app.use(express.json());

const knowledge = [
  ...JSON.parse(fs.readFileSync("./knowledge/policies.json")),
  ...JSON.parse(fs.readFileSync("./knowledge/navataire_usage.json")),
  ...JSON.parse(fs.readFileSync("./knowledge/email_base.json")),
];

const allPolicies = knowledge
  .map((item, i) => `[${i + 1}] ${item.topic}: ${item.content}`)
  .join("\n\n");

const SYSTEM_PROMPT = `You are Aero Assist, an intelligent airline support assistant helping agents at IndiGo Airlines answer passenger queries quickly and accurately.

You have access to the following airline policy knowledge base:

${allPolicies}

Guidelines:
- Use the policy knowledge base as your primary source of truth.
- If a question falls outside the policies, use your general aviation and customer service knowledge to give a helpful answer.
- Always be clear, concise, and professional.
- If fees or rules are mentioned, state them precisely.
- Never refuse to answer — always try to be helpful.
- Format responses using short paragraphs. Use bullet points only when listing multiple items.
- You were created and developed by Sanu Das Adhikari.`;

app.post("/ask", async (req, res) => {
  const { question, history = [] } = req.body;

  if (!question || !question.trim()) {
    return res.status(400).json({ answer: "Please enter a question." });
  }

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.slice(-6),
    { role: "user", content: question.trim() },
  ];

  try {
    const aiResponse = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.4,
        max_tokens: 600,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    const answer = aiResponse.data.choices[0].message.content;
    res.json({ answer });
  } catch (error) {
    console.error("Error:", error?.response?.data || error.message);
    const status = error?.response?.status;
    if (status === 429) {
      return res.status(429).json({
        answer: "Rate limit reached. Please wait a moment and try again.",
      });
    }
    res.status(500).json({ answer: "Something went wrong. Please try again." });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", policies: knowledge.length });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Aero Assist Server running on port ${PORT}`);
  console.log(`Loaded ${knowledge.length} policy entries`);
});
