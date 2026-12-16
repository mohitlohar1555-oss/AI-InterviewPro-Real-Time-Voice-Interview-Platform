// Answer evaluation service.
// Primary: AI model (OpenAI-compatible API) when OPENAI_API_KEY is configured —
// the model judges the answer against the domain reference rubric.
// Fallback: rubric-based conceptual evaluator (concept-group coverage,
// explanation structure, communication analysis). It does NOT rely on a
// single keyword: each concept accepts multiple phrasings and partial credit
// is given per concept group, combined with depth/clarity signals.

const FILLERS = ["um", "uh", "like", "you know", "actually", "basically", "so yeah", "hmm"];

function analyzeCommunication(text, durationSec) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  const lower = " " + (text || "").toLowerCase() + " ";
  const fillerCount = FILLERS.reduce((n, f) => n + (lower.split(" " + f + " ").length - 1), 0);
  const sentences = (text || "").split(/[.!?]+/).filter(s => s.trim().length > 2);
  const avgSentence = sentences.length ? words.length / sentences.length : words.length;
  const wpm = durationSec > 3 ? Math.round(words.length / (durationSec / 60)) : null;
  // Grammar heuristics: capitalization, terminal punctuation, repeated words
  let grammarIssues = 0;
  if (text && !/[.!?]\s*$/.test(text.trim())) grammarIssues++;
  if (/\b(\w+)\s+\1\b/i.test(text || "")) grammarIssues++;
  if (/\bi\b/.test(text || "") && !/\bI\b/.test(text || "")) grammarIssues++;
  const vocab = new Set(words.map(w => w.toLowerCase().replace(/[^a-z]/g, ""))).size;
  return {
    wordCount: words.length, fillerCount, sentenceCount: sentences.length,
    avgSentenceLength: Math.round(avgSentence * 10) / 10,
    speakingPaceWpm: wpm, grammarIssues,
    vocabularyRichness: words.length ? Math.round((vocab / words.length) * 100) : 0,
  };
}


// Specific grammar-mistake detection with corrections (coaching feedback).
function findGrammarMistakes(text) {
  const t = " " + (text || "") + " ";
  const rules = [
    [/\bi am (go|come|do|have|work|study|live|know|want|need)\b/i, m => [`"${m.trim()}"`, `Use simple present for habits: "I ${m.trim().split(" ").pop()}" (not "I am ...")`]],
    [/\b(he|she|it) (go|come|do|have|work|study|live|know|want|need|play|make)\b/i, m => [`"${m.trim()}"`, `Add -s/-es with he/she/it, e.g. "he goes", "she works"`]],
    [/\bi (is|are|was|were)\b/i, m => [`"${m.trim()}"`, `Say "I am" (present) or "I was" (past)`]],
    [/\bthey (is|was)\b/i, m => [`"${m.trim()}"`, `Say "they are" / "they were"`]],
    [/\bwe (is|was)\b/i, m => [`"${m.trim()}"`, `Say "we are" / "we were"`]],
    [/\bmore (better|easier|faster|good)\b/i, m => [`"${m.trim()}"`, `Do not use "more" with -er forms: just "${m.trim().split(" ").pop()}"`]],
    [/\bdid not (went|came|did|saw|took|made)\b/i, m => [`"${m.trim()}"`, `After "did not", use base verb: "did not go/come/see"`]],
    [/\byesterday i (go|come|do|see)\b/i, m => [`"${m.trim()}"`, `Past time (yesterday) needs past tense: "went/came/did/saw"`]],
    [/\bi have went\b/i, () => [`"I have went"`, `Say "I have gone"`]],
    [/\bmy self\b/i, () => [`"my self"`, `Say "myself" or "I am ..."`]],
    [/\breturn back\b/i, () => [`"return back"`, `Say only "return" (back is extra)`]],
    [/\bdiscuss about\b/i, () => [`"discuss about"`, `Say only "discuss" (no "about")`]],
    [/\bcousin brother|cousin sister\b/i, m => [`"${m.trim()}"`, `Say only "cousin"`]],
    [/\bi am having (a|an|the)? ?(car|house|degree|experience|knowledge)\b/i, m => [`"${m.trim()}"`, `For possession say "I have", not "I am having"`]],
    [/\b(\w+)\s+\1\b/i, m => [`"${m.trim()}"`, `Repeated word — say it once`]],
  ];
  const out = [];
  for (const [re, fix] of rules) {
    const m = t.match(re);
    if (m) { const [mistake, correction] = fix(m[0]); out.push({ mistake, correction }); }
  }
  if (text && text.trim().length > 15 && !/[.!?]\s*$/.test(text.trim()))
    out.push({ mistake: "No full stop at end", correction: "End sentences with a full stop." });
  return out.slice(0, 8);
}

function rubricEvaluate(question, answer) {
  const text = (answer || "").toLowerCase();
  const groups = question.concepts || [];
  let covered = 0;
  const hit = [], missed = [];
  for (const group of groups) {
    const ok = group.some(term => text.includes(term.toLowerCase()));
    if (ok) { covered++; hit.push(group[0]); } else missed.push(group[0]);
  }
  const coverage = groups.length ? covered / groups.length : 0;
  const words = (answer || "").trim().split(/\s+/).filter(Boolean).length;
  const depth = Math.min(words / 70, 1);                       // fuller explanations score higher
  const structure = /(because|for example|first|then|finally|so that|which means)/i.test(answer || "") ? 1 : 0.4;
  const correctness = Math.min(1, coverage * 0.85 + depth * 0.1 + structure * 0.05);
  return { coverage, correctness, hit, missed, depth, structure };
}

async function aiEvaluate(question, answer) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const base = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const prompt = `You are an expert technical interviewer. Evaluate the candidate answer against the reference rubric.
Question: ${question.question}
Reference answer summary: ${question.model}
Required concepts: ${question.concepts.map(g => g.join(" / ")).join("; ")}
Candidate answer: ${answer}
Reply ONLY with JSON: {"correctness":0-1,"relevance":0-1,"conceptualUnderstanding":0-1,"explanationQuality":0-1,"problemSolving":0-1,"feedback":"2-3 sentences","followUp":"one follow-up question"}`;
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.2 }),
  });
  if (!res.ok) throw new Error(`AI API ${res.status}`);
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content || "{}";
  return JSON.parse(raw.replace(/```json|```/g, "").trim());
}

// Returns per-question marks. Category maxima: technical 35, accuracy 25,
// communication 20, problemSolving 10, grammarFluency 10 (per whole interview,
// divided across questions by the caller via fractions).
async function evaluateAnswer(question, answer, durationSec) {
  const comm = analyzeCommunication(answer, durationSec);
  let ai = null;
  try { ai = await aiEvaluate(question, answer); } catch (e) { ai = null; }
  const rubric = rubricEvaluate(question, answer);

  const correctness = ai?.correctness ?? rubric.correctness;
  const relevance = ai?.relevance ?? Math.min(1, rubric.coverage + 0.15);
  const conceptual = ai?.conceptualUnderstanding ?? rubric.coverage;
  const explanation = ai?.explanationQuality ?? (rubric.depth * 0.6 + rubric.structure * 0.4);
  const problemSolving = ai?.problemSolving ?? (correctness * 0.7 + explanation * 0.3);

  // Communication fraction (approximate coaching feedback, not a judgement
  // of confidence, personality, honesty, intelligence, or accent).
  const paceScore = comm.speakingPaceWpm == null ? 0.8
    : comm.speakingPaceWpm >= 90 && comm.speakingPaceWpm <= 170 ? 1
    : comm.speakingPaceWpm >= 60 && comm.speakingPaceWpm <= 200 ? 0.7 : 0.45;
  const fillerScore = Math.max(0.3, 1 - comm.fillerCount * 0.12);
  const clarityScore = comm.avgSentenceLength >= 6 && comm.avgSentenceLength <= 24 ? 1 : 0.65;
  const communication = (paceScore + fillerScore + clarityScore) / 3;
  const grammarFluency = Math.max(0.2,
    1 - comm.grammarIssues * 0.18 - Math.min(comm.fillerCount, 5) * 0.05);

  const verdict = correctness >= 0.75 ? "Correct"
    : correctness >= 0.45 ? "Partially Correct" : "Incorrect";

  const feedback = ai?.feedback || (
    verdict === "Correct"
      ? `Good answer. You covered: ${rubric.hit.join(", ") || "the key ideas"}.`
      : `You covered ${rubric.hit.length ? rubric.hit.join(", ") : "few key points"}. Missing: ${rubric.missed.join(", ") || "more depth"}. Reference: ${question.model}`);

  return {
    fractions: {
      technical: (conceptual * 0.6 + correctness * 0.4),
      accuracy: (correctness * 0.7 + relevance * 0.3),
      communication, problemSolving, grammarFluency,
    },
    verdict, feedback,
    followUp: ai?.followUp || (rubric.missed.length
      ? `Can you explain more about ${rubric.missed[0]}?`
      : "Can you give a real project example of this?"),
    communicationAnalysis: comm,
    grammarMistakes: findGrammarMistakes(answer),
    evaluatedBy: ai ? "AI model (rubric-based)" : "Rubric evaluator (configure OPENAI_API_KEY for AI model)",
  };
}

module.exports = { evaluateAnswer, analyzeCommunication, findGrammarMistakes };
