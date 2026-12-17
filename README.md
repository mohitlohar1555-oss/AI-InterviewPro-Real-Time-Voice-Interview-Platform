# AI InterviewPro — Real-Time Voice Interview Platform

Built by **Mohit Gadilohar** ([GitHub](https://github.com/mohitlohar1555-oss) ·
[LinkedIn](https://www.linkedin.com/in/mohit-gadilohar-devops/)).

A real face-to-face voice interview in the browser — **not a chatbot**.
Alex, a real acting AI interviewer (hands moving, mouth opening while he
speaks, nodding and listening), greets you by name, asks every question
aloud in a natural human voice, listens to your real voice answer, speaks
your marks back, and writes the question, marks and grammar corrections on
a digital board. Anyone from any field can open the website, register, and
practice.

**Live interview studio (advanced light UI):** white sidebar with
InterviewPro logo · white + soft lavender background · purple-to-blue
gradient accents · Alex acting video in a rounded card with ● Recording,
name badge, your camera picture-in-picture and round call controls ·
live voice waveform · "YOUR TURN — SPEAK NOW" caption bar · 📋 Digital
Board (light whiteboard) · green Overall Score card with score ring ·
Skill Breakdown animated bars · AI Video Score radar · 📊 Mini Dashboard
(total interviews, best and average score, live marks) · AI Coach Chat.

**Report card:** Completed pill, big green score **/100**, Overall
Performance, and green bars each out of 100 — Technical Knowledge,
Communication Skills, Answer Accuracy, Problem Solving, Grammar & Fluency.

## Architecture

```
Browser (frontend/index.html — landing, auth, dashboard, interview room,
         results analytics, admin)  ── Web Speech API: TTS + speech-to-text
        │  REST /api/*
Nginx (reverse proxy, port 80)
        │
Node.js + Express backend (backend/server.js)
        ├── Auth (scrypt password hashing + HMAC tokens)
        ├── Interview sessions + question bank (backend/questions.js)
        ├── Evaluation service (backend/evaluator.js)
        │     • AI model when OPENAI_API_KEY is set (rubric-based prompt)
        │     • Built-in rubric evaluator otherwise (concept-group coverage,
        │       explanation depth/structure, communication analysis)
        └── Storage: backend/data.json (local/demo) → RDS PostgreSQL /
            MongoDB in production (database/schema.sql)
AWS: EC2 (Docker host) • S3 (report storage) • RDS PostgreSQL • Terraform
CI/CD: Jenkinsfile (test → Docker build → ECR push → EC2 deploy → health check)
```

## Folder structure

```
ai-interviewpro/
├── frontend/
│   ├── index.html           Premium purple studio UI (Alex + digital board)
│   └── assets/              interviewer.jpg + interviewer.mp4 (acting Alex)
├── backend/
│   ├── server.js            API: auth, interviews, results, admin
│   ├── evaluator.js         AI + rubric evaluation, communication analysis
│   ├── questions.js         Question bank with reference rubrics
│   └── package.json
├── database/schema.sql      PostgreSQL schema for RDS
├── terraform/main.tf        VPC, EC2, S3, RDS provisioning
├── Dockerfile               App container (Node 20, healthcheck)
├── docker-compose.yml       App + Nginx
├── nginx.conf               Reverse proxy
├── Jenkinsfile              CI/CD pipeline
└── .env.example             Configuration template (no real secrets)
```

## Run locally

```bash
cp .env.example .env        # set JWT_SECRET; optionally OPENAI_API_KEY
cd backend && npm install && npm start
# open http://localhost:3000
```

Demo accounts (seeded, clearly demo data):
- Candidate: `candidate@demo.com` / `demo123`
- Admin: `admin@demo.com` / `admin123`

## Run with Docker

```bash
docker compose up -d --build
# open http://localhost   (Nginx → app)
```

## Configure the AI model (optional but recommended)

Set in `.env` (never hardcode keys):

```
OPENAI_API_KEY=sk-...            # from your AI provider console
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1   # any OpenAI-compatible endpoint
```

With a key, every answer is judged by the AI model against the question's
reference rubric (correctness, relevance, conceptual understanding,
explanation quality, problem solving) with written feedback and a follow-up
question. Without a key, the built-in rubric evaluator scores concept-group
coverage with multiple accepted phrasings plus depth/structure signals —
not single-keyword matching.

## Real voice interview (all fields)

Use Chrome or Edge and allow microphone + camera. Alex greets you by name,
speaks each question while his mouth and hands move, then listens
automatically — you just speak. After your answer he speaks back your
marks (for example, "That answer scored 91 out of 100") or explains what
was missing, and the digital board shows marks, feedback and specific
grammar mistakes with corrections. At the end he announces your final
score out of 100. Camera is local practice only — nothing is recorded or
uploaded. Domains cover IT (AWS, DevOps, Docker, Linux, Jenkins, Python,
Java, Data Science, Full Stack) and non-IT fields (Marketing, Finance,
Healthcare, Mechanical, Civil, Electrical, Teaching, Sales & BPO,
General/Fresher) plus HR.

## Scoring (sums to 100)

| Category | Marks |
|---|---|
| Technical Knowledge | 35 |
| Answer Accuracy | 25 |
| Communication Skills | 20 |
| Problem Solving | 10 |
| Grammar & Fluency | 10 |

Communication analysis covers grammar, sentence formation, vocabulary,
fluency, clarity, speaking pace and filler words. It is approximate coaching
feedback only — it does **not** claim to measure confidence, personality,
honesty or intelligence, and does not judge accent or facial expressions.

## Deploy on AWS

```bash
cd terraform
terraform init
terraform apply -var="key_name=<your-ec2-keypair>"   # TF_VAR_db_password=...
# SSH to the EC2 output IP, clone the repo, then:
docker compose up -d --build
```

Jenkins: create a pipeline job from this repo's `Jenkinsfile`, add
credentials `docker-registry-url` and `ec2-ssh-key`, set `EC2_HOST`.

## API summary

- `POST /api/auth/register` · `POST /api/auth/login`
- `POST /api/interviews` (config → session + questions)
- `POST /api/interviews/:id/answer` (evaluate one answer)
- `POST /api/interviews/:id/finish` (final report, categories sum to total)
- `GET /api/interviews` · `GET /api/interviews/:id`
- `GET /api/admin/candidates|interviews|questions` (admin only)
- `GET /api/health`
