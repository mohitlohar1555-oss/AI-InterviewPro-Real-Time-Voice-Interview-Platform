// AI InterviewPro — backend API (Express).
// Local/demo storage: JSON file (data.json). Production: point DATABASE_URL
// at RDS PostgreSQL / MongoDB using database/schema.sql (see README).
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { QUESTIONS, pickQuestions } = require("./questions");
const { evaluateAnswer } = require("./evaluator");

const app = express();
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "..", "frontend")));

const DB_FILE = path.join(__dirname, "data.json");
const SECRET = process.env.JWT_SECRET || "dev-only-change-me";
let db = { users: [], interviews: [] };
try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch {}
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

// ---- seed demo accounts (clearly marked demo data) ----
function hash(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return salt + ":" + crypto.scryptSync(pw, salt, 32).toString("hex");
}
function seed() {
  if (!db.users.find(u => u.email === "candidate@demo.com"))
    db.users.push({ id: "u-demo", name: "Demo Candidate", email: "candidate@demo.com", role: "candidate", password: hash("demo123") });
  if (!db.users.find(u => u.email === "admin@demo.com"))
    db.users.push({ id: "u-admin", name: "Demo Admin", email: "admin@demo.com", role: "admin", password: hash("admin123") });
  save();
}
seed();

// ---- auth (HMAC token) ----
const sign = payload => {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return body + "." + sig;
};
function auth(req, res, next) {
  const t = (req.headers.authorization || "").replace("Bearer ", "");
  const [body, sig] = t.split(".");
  if (!body || crypto.createHmac("sha256", SECRET).update(body).digest("base64url") !== sig)
    return res.status(401).json({ error: "Please log in again." });
  req.user = JSON.parse(Buffer.from(body, "base64url").toString());
  next();
}
const adminOnly = (req, res, next) =>
  req.user.role === "admin" ? next() : res.status(403).json({ error: "Admin access only." });
const publicUser = u => ({ id: u.id, name: u.name, email: u.email, role: u.role });

app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !/^\S+@\S+\.\S+$/.test(email || "") || (password || "").length < 6)
    return res.status(400).json({ error: "Enter a name, valid email and a password of 6+ characters." });
  if (db.users.find(u => u.email === email.toLowerCase()))
    return res.status(409).json({ error: "An account with this email already exists. Please log in." });
  const user = { id: "u-" + crypto.randomUUID().slice(0, 8), name, email: email.toLowerCase(), role: "candidate", password: hash(password) };
  db.users.push(user); save();
  res.json({ token: sign(publicUser(user)), user: publicUser(user) });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const user = db.users.find(u => u.email === (email || "").toLowerCase());
  if (!user) return res.status(401).json({ error: "Invalid email or password." });
  const [salt, expected] = user.password.split(":");
  if (crypto.scryptSync(password || "", salt, 32).toString("hex") !== expected)
    return res.status(401).json({ error: "Invalid email or password." });
  res.json({ token: sign(publicUser(user)), user: publicUser(user) });
});

// ---- interview flow ----
app.post("/api/interviews", auth, (req, res) => {
  const { type = "Technical", level = "Fresher", domain = "AWS",
          duration = 10, difficulty = "Easy" } = req.body || {};
  const count = duration <= 10 ? 5 : duration <= 20 ? 8 : 10;
  const questions = pickQuestions({ type, level, domain, difficulty, count });
  if (!questions.length) return res.status(400).json({ error: "No questions for this configuration yet." });
  const interview = {
    id: "iv-" + crypto.randomUUID().slice(0, 8), userId: req.user.id,
    config: { type, level, domain, duration, difficulty },
    status: "in-progress", startedAt: new Date().toISOString(),
    questions: questions.map(q => ({ ...q, answer: null, evaluation: null })),
    result: null,
  };
  db.interviews.push(interview); save();
  res.json({ interview: stripAnswers(interview) });
});
const stripAnswers = iv => ({
  ...iv, questions: iv.questions.map(({ concepts, model, ...q }) => q),
});

app.post("/api/interviews/:id/answer", auth, async (req, res) => {
  const iv = db.interviews.find(i => i.id === req.params.id && i.userId === req.user.id);
  if (!iv || iv.status !== "in-progress") return res.status(404).json({ error: "Interview not found or already finished." });
  const { questionId, answer, durationSec } = req.body || {};
  const q = iv.questions.find(x => x.id === questionId);
  if (!q) return res.status(400).json({ error: "Unknown question." });
  if (!answer || answer.trim().split(/\s+/).length < 3)
    return res.status(400).json({ error: "Please give a slightly longer answer (at least a sentence)." });
  q.answer = answer.trim();
  q.evaluation = await evaluateAnswer(q, q.answer, Number(durationSec) || 0);
  save();
  const answered = iv.questions.filter(x => x.answer).length;
  res.json({ evaluation: q.evaluation, answered, total: iv.questions.length,
             done: answered === iv.questions.length });
});

app.post("/api/interviews/:id/finish", auth, (req, res) => {
  const iv = db.interviews.find(i => i.id === req.params.id && i.userId === req.user.id);
  if (!iv) return res.status(404).json({ error: "Interview not found." });
  const answered = iv.questions.filter(q => q.evaluation);
  if (!answered.length) return res.status(400).json({ error: "Answer at least one question first." });
  const MAX = { technical: 35, accuracy: 25, communication: 20, problemSolving: 10, grammarFluency: 10 };
  const categories = {};
  for (const k of Object.keys(MAX)) {
    const avg = answered.reduce((s, q) => s + q.evaluation.fractions[k], 0) / answered.length;
    categories[k] = Math.round(avg * MAX[k] * 10) / 10;
  }
  // Ensure category scores add up exactly to the final score.
  const total = Math.round(Object.values(categories).reduce((a, b) => a + b, 0));
  const drift = total - Object.values(categories).reduce((a, b) => a + b, 0);
  categories.technical = Math.round((categories.technical + drift) * 10) / 10;

  const perQuestion = iv.questions.map(q => ({
    id: q.id, question: q.question, answer: q.answer,
    verdict: q.evaluation?.verdict || "Not answered",
    marks: q.evaluation
      ? Math.round((q.evaluation.fractions.technical * 35 + q.evaluation.fractions.accuracy * 25 +
          q.evaluation.fractions.communication * 20 + q.evaluation.fractions.problemSolving * 10 +
          q.evaluation.fractions.grammarFluency * 10) / 10 * 10) / 10
      : 0,
    feedback: q.evaluation?.feedback || "No answer given.",
    grammarMistakes: q.evaluation?.grammarMistakes || [],
    communication: q.evaluation?.communicationAnalysis || null,
  }));
  const strengths = [], weaknesses = [], suggestions = [];
  if (categories.technical >= 24) strengths.push("Strong technical knowledge");
  else { weaknesses.push("Technical concepts need depth"); suggestions.push("Revise core concepts and explain with project examples."); }
  if (categories.communication >= 14) strengths.push("Clear communication");
  else { weaknesses.push("Communication clarity"); suggestions.push("Use short sentences: point, example, result. Speak slowly."); }
  if (categories.grammarFluency >= 7) strengths.push("Good grammar and fluency");
  else { weaknesses.push("Grammar / filler words"); suggestions.push("Reduce filler words (um, like); pause silently instead."); }
  if (categories.problemSolving >= 7) strengths.push("Good problem-solving approach");
  else suggestions.push("Structure answers: problem → approach → steps → result.");

  iv.status = "completed"; iv.finishedAt = new Date().toISOString();
  iv.result = { total, percentage: total, categories, max: MAX, perQuestion,
                strengths, weaknesses, suggestions,
                counts: {
                  correct: perQuestion.filter(p => p.verdict === "Correct").length,
                  partial: perQuestion.filter(p => p.verdict === "Partially Correct").length,
                  incorrect: perQuestion.filter(p => p.verdict === "Incorrect").length,
                } };
  save();
  res.json({ interview: { ...stripAnswers(iv), result: iv.result } });
});

app.get("/api/interviews", auth, (req, res) => {
  const mine = db.interviews.filter(i => i.userId === req.user.id)
    .map(i => ({ id: i.id, config: i.config, status: i.status, startedAt: i.startedAt,
                 total: i.result?.total ?? null }));
  res.json({ interviews: mine.reverse() });
});
app.get("/api/interviews/:id", auth, (req, res) => {
  const iv = db.interviews.find(i => i.id === req.params.id &&
    (i.userId === req.user.id || req.user.role === "admin"));
  if (!iv) return res.status(404).json({ error: "Interview not found." });
  res.json({ interview: { ...stripAnswers(iv), result: iv.result } });
});

// ---- admin ----
app.get("/api/admin/candidates", auth, adminOnly, (req, res) => {
  res.json({ candidates: db.users.filter(u => u.role === "candidate").map(u => ({
    ...publicUser(u),
    interviews: db.interviews.filter(i => i.userId === u.id).length,
    bestScore: Math.max(0, ...db.interviews.filter(i => i.userId === u.id).map(i => i.result?.total || 0)),
  })) });
});
app.get("/api/admin/interviews", auth, adminOnly, (req, res) => {
  res.json({ interviews: db.interviews.map(i => ({
    id: i.id, candidate: db.users.find(u => u.id === i.userId)?.name || i.userId,
    config: i.config, status: i.status, startedAt: i.startedAt, total: i.result?.total ?? null,
  })).reverse() });
});
app.get("/api/admin/questions", auth, adminOnly, (req, res) => {
  res.json({ questions: QUESTIONS.map(({ concepts, ...q }) => q),
             domains: [...new Set(QUESTIONS.map(q => q.domain))] });
});

app.get("/api/health", (req, res) => res.json({ status: "healthy", app: "AI InterviewPro",
  aiModel: process.env.OPENAI_API_KEY ? (process.env.OPENAI_MODEL || "gpt-4o-mini") : "rubric fallback" }));
app.use((err, req, res, next) => res.status(500).json({ error: "Something went wrong. Please try again." }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AI InterviewPro running on http://localhost:${PORT}`));
