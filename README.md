# AI InterviewPro — Real-Time AI Interview & Candidate Assessment Platform

Built by **Mohit Gadilohar**. Candidates attend technical/HR interviews in the
browser: the AI interviewer speaks questions, listens to voice (or text)
answers, evaluates them against domain reference rubrics, assesses
communication, and generates a detailed report with a final score out of 100.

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
├── frontend/index.html      Complete SPA UI (dark navy/blue/white)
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

## Face-to-face voice interview (all fields)

The interview room is a video-call style screen: AI interviewer tile on one
side, candidate camera tile on the other (camera is local practice only —
nothing recorded or uploaded). The AI speaks each question aloud, then
listens automatically; live captions show the question and the candidate's
words. After each answer the candidate sees marks for that answer, feedback,
and specific grammar mistakes with corrections. Domains cover IT (AWS,
DevOps, Docker, Linux, Jenkins, Python, Java, Data Science, Full Stack) and
non-IT fields (Marketing, Finance, Healthcare, Mechanical, Civil,
Electrical, Teaching, Sales & BPO, General/Fresher) plus HR — anyone can
open the website, register, and practice.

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
