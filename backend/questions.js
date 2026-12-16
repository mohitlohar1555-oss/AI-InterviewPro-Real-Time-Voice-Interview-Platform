// Question bank. Each question carries a reference rubric: concept groups
// (with accepted phrasings) the evaluator checks for conceptual coverage,
// plus a model-answer summary used by the AI evaluator prompt.
const Q = (domain, level, difficulty, type, question, concepts, model) =>
  ({ domain, level, difficulty, type, question, concepts, model });

const QUESTIONS = [
  // ---------------- AWS ----------------
  Q("AWS","Fresher","Easy","Technical","What is Amazon EC2 and what is it used for?",
    [["virtual server","virtual machine","compute instance","instance"],["launch","create","run applications","host"],["scal","resize","instance type"],["pay","on-demand","billing"]],
    "EC2 provides resizable virtual servers in the cloud; you launch instances of chosen types and pay for what you use."),
  Q("AWS","Fresher","Easy","Technical","What is Amazon S3 and what are its main use cases?",
    [["object storage","store objects","store files"],["bucket"],["static website","hosting","backup","data lake"],["durability","eleven nines","versioning"]],
    "S3 is object storage in buckets, used for backups, static websites, data lakes; extremely durable with versioning."),
  Q("AWS","Intermediate","Medium","Technical","Explain the difference between a Security Group and a Network ACL in a VPC.",
    [["security group","instance level","stateful"],["network acl","nacl","subnet level","stateless"],["allow","deny"],["return traffic","automatically"]],
    "Security groups are stateful firewalls at instance level (allow rules only); NACLs are stateless at subnet level with allow and deny rules."),
  Q("AWS","Intermediate","Medium","Technical","How does an Application Load Balancer distribute traffic and check health?",
    [["listener","target group"],["health check"],["distribute","round robin","routing"],["availability zone","multi-az","high availability"]],
    "ALB listeners forward to target groups; health checks remove unhealthy targets; traffic spreads across AZs."),
  Q("AWS","Experienced","Hard","Technical","Design a highly available three-tier architecture on AWS. Explain each tier.",
    [["vpc","public subnet","private subnet"],["load balancer","alb","auto scaling"],["app tier","ec2","ecs","fargate"],["rds","multi-az","database"],["security group","iam","least privilege"]],
    "Web tier in public subnets behind ALB, app tier in private subnets with Auto Scaling, RDS Multi-AZ in isolated subnets, least-privilege security groups."),
  Q("AWS","Intermediate","Medium","Technical","What is IAM and how do roles differ from users?",
    [["identity and access management","permissions"],["user","long-term","credentials"],["role","temporary","assume"],["least privilege","policy"]],
    "IAM controls who can do what; users have long-term credentials, roles give temporary credentials assumed by services or people; follow least privilege."),
  // ---------------- DevOps ----------------
  Q("DevOps","Fresher","Easy","Technical","What is DevOps and why is it used?",
    [["development","operations","collaboration"],["automation"],["ci/cd","continuous integration","continuous delivery"],["faster","reliable","release"]],
    "DevOps unites development and operations through automation and CI/CD for faster, more reliable releases."),
  Q("DevOps","Intermediate","Medium","Technical","Explain CI/CD and the stages of a typical pipeline.",
    [["continuous integration","build","test"],["continuous delivery","deployment"],["artifact","docker image"],["deploy","staging","production","approval"]],
    "CI builds and tests every change; CD deploys artifacts through staging to production, often with approvals."),
  Q("DevOps","Intermediate","Medium","Technical","What is Infrastructure as Code and which tools have you used?",
    [["infrastructure as code","iac","code"],["terraform","cloudformation"],["version control","git"],["repeatable","consistent","idempotent"]],
    "IaC defines infrastructure in code (Terraform/CloudFormation), versioned in Git, repeatable and consistent."),
  Q("DevOps","Experienced","Hard","Technical","How would you monitor a production application and respond to an incident?",
    [["metrics","logs","traces","cloudwatch","prometheus"],["alert","alarm","threshold"],["dashboard","sla","slo"],["root cause","postmortem","rollback"]],
    "Collect metrics/logs/traces, alert on symptoms, dashboards, triage, rollback if needed, blameless postmortem."),
  Q("DevOps","Fresher","Easy","Technical","What is Git and why do teams use version control?",
    [["version control","track changes"],["repository","commit","branch"],["collaboration","merge","pull request"],["history","rollback"]],
    "Git tracks code changes in repositories; branches and pull requests enable collaboration and rollback."),
  // ---------------- Docker ----------------
  Q("Docker","Fresher","Easy","Technical","What is Docker and how is a container different from a virtual machine?",
    [["container","package","dependencies"],["image"],["virtual machine","hypervisor","guest os"],["lightweight","fast","share kernel"]],
    "Docker packages apps with dependencies into containers sharing the host kernel; VMs run full guest OSs, heavier and slower."),
  Q("Docker","Intermediate","Medium","Technical","Explain Dockerfile, image, and container with an example.",
    [["dockerfile","instructions","from"],["image","built","layers"],["container","running instance"],["docker build","docker run"]],
    "A Dockerfile defines build steps; building creates a layered image; running an image creates a container."),
  Q("Docker","Intermediate","Medium","Technical","How do you reduce Docker image size and improve build speed?",
    [["multi-stage","alpine","base image"],["layer cache","dockerignore"],["copy","dependencies first"],["slim","distroless"]],
    "Multi-stage builds, small base images, .dockerignore, and ordering layers for cache reuse."),
  Q("Docker","Experienced","Hard","Technical","How would you run containers in production on AWS?",
    [["ecs","eks","fargate","kubernetes"],["ecr","registry"],["load balancer","alb","service"],["auto scaling","health check","cloudwatch"]],
    "Push images to ECR, run on ECS Fargate or EKS behind ALB with health checks, autoscaling and CloudWatch logs."),
  // ---------------- Linux ----------------
  Q("Linux","Fresher","Easy","Technical","How do you check disk usage, memory usage, and running processes in Linux?",
    [["df","disk"],["free","memory"],["ps","top","process"],["htop"]],
    "df -h for disk, free -h for memory, ps/top/htop for processes."),
  Q("Linux","Intermediate","Medium","Technical","Explain file permissions in Linux with an example.",
    [["read","write","execute","rwx"],["owner","group","others"],["chmod","755","644"],["chown"]],
    "Permissions rwx for owner/group/others; chmod 755 = rwxr-xr-x; chown changes ownership."),
  Q("Linux","Intermediate","Medium","Technical","A web server is not responding. How do you troubleshoot on Linux?",
    [["systemctl","service status"],["logs","journalctl","tail"],["port","netstat","ss","curl"],["cpu","memory","disk"]],
    "Check service status, logs, listening ports, curl locally, then CPU/memory/disk."),
  Q("Linux","Experienced","Hard","Technical","How do you secure an SSH server on Linux?",
    [["key-based","disable password","public key"],["port","fail2ban"],["root login","disable"],["firewall","security group","allowlist"]],
    "Key-only auth, disable root/password login, fail2ban, restrict source IPs via firewall/security group."),
  // ---------------- Jenkins ----------------
  Q("Jenkins","Fresher","Easy","Technical","What is Jenkins and what is a Jenkins pipeline?",
    [["automation server","ci/cd"],["pipeline","stages"],["jenkinsfile"],["build","test","deploy"]],
    "Jenkins automates CI/CD; a pipeline defines stages (build/test/deploy) usually in a Jenkinsfile."),
  Q("Jenkins","Intermediate","Medium","Technical","Explain the stages you would write in a Jenkinsfile for a Docker app.",
    [["checkout","git"],["build","test"],["docker build","push","registry"],["deploy","approval","environment"]],
    "Checkout, build/test, docker build and push to registry, deploy with approval gates per environment."),
  Q("Jenkins","Intermediate","Medium","Technical","How do you manage credentials and secrets in Jenkins?",
    [["credentials store","secret text"],["environment variable","withcredentials"],["mask","logs"],["least privilege","rbac"]],
    "Store secrets in Jenkins credentials, inject via withCredentials, masked in logs, least-privilege access."),
  Q("Jenkins","Experienced","Hard","Technical","How do you scale Jenkins for many teams?",
    [["agent","node","distributed"],["controller","master"],["kubernetes","dynamic agents"],["pipeline as code","shared library"]],
    "Distributed agents (dynamic on Kubernetes), controller/agent split, shared libraries, folder RBAC."),
  // ---------------- Python ----------------
  Q("Python","Fresher","Easy","Technical","What are lists, tuples, and dictionaries in Python?",
    [["list","mutable","ordered"],["tuple","immutable"],["dictionary","key-value","dict"],["example"]],
    "Lists are ordered and mutable, tuples immutable, dictionaries store key-value pairs."),
  Q("Python","Intermediate","Medium","Technical","Explain decorators and generators in Python.",
    [["decorator","wrap","function"],["generator","yield"],["iterator","lazy","memory"],["example"]],
    "Decorators wrap functions to add behavior; generators yield values lazily, saving memory."),
  Q("Python","Intermediate","Medium","Technical","How do you handle exceptions and files safely in Python?",
    [["try","except","finally"],["with","context manager"],["raise","custom exception"],["close","resource"]],
    "try/except/finally for errors; with-blocks guarantee files close; raise custom exceptions when needed."),
  Q("Python","Experienced","Hard","Technical","How would you design a REST API in Python for production?",
    [["fastapi","flask","django"],["validation","pydantic","schema"],["authentication","jwt","oauth"],["database","orm","migration"],["logging","testing","docker"]],
    "FastAPI/Flask with validation, JWT auth, ORM+migrations, tests, logging, containerized deployment."),
  // ---------------- Java ----------------
  Q("Java","Fresher","Easy","Technical","Explain OOP concepts: encapsulation, inheritance, polymorphism, abstraction.",
    [["encapsulation","private","getter"],["inheritance","extends","reuse"],["polymorphism","override","overload"],["abstraction","interface","abstract"]],
    "Encapsulation hides data, inheritance reuses code, polymorphism allows many forms, abstraction hides complexity."),
  Q("Java","Intermediate","Medium","Technical","Difference between ArrayList and LinkedList, and HashMap internals?",
    [["arraylist","array","random access"],["linkedlist","node","insert"],["hashmap","hash","bucket"],["collision","equals","hashcode"]],
    "ArrayList is array-backed (fast access), LinkedList node-based (fast inserts); HashMap hashes keys into buckets, handling collisions."),
  Q("Java","Intermediate","Medium","Technical","How does JVM memory and garbage collection work?",
    [["heap","stack"],["young generation","old generation"],["garbage collection","gc","unreachable"],["jvm","bytecode"]],
    "JVM runs bytecode; objects live on heap (young/old generations), GC reclaims unreachable objects."),
  Q("Java","Experienced","Hard","Technical","How would you build a scalable Spring Boot microservice?",
    [["spring boot","rest","controller"],["database","jpa","repository"],["security","jwt","oauth"],["docker","kubernetes","actuator"],["circuit breaker","resilience"]],
    "Spring Boot REST + JPA, JWT security, Actuator health/metrics, Docker/Kubernetes, resilience patterns."),
  // ---------------- HR ----------------
  Q("HR","Fresher","Easy","HR","Tell me about yourself.",
    [["background","education"],["skills","strength"],["project","experience"],["goal","career","why"]],
    "Structured intro: background, skills, a project, and career goal linked to the role."),
  Q("HR","Fresher","Easy","HR","Why should we hire you?",
    [["skills","match","role"],["learn","quick"],["team","contribute"],["example","project"]],
    "Connect your skills to the role with an example, show learning attitude and team fit."),
  Q("HR","Intermediate","Medium","HR","Describe a difficult problem you solved. What was your approach?",
    [["problem","situation"],["approach","steps","analyze"],["result","outcome"],["learn"]],
    "STAR format: situation, task, action, result, and what you learned."),
  Q("HR","Intermediate","Medium","HR","Where do you see yourself in three years?",
    [["growth","skill"],["responsibility","senior"],["company","contribute"],["plan","learn"]],
    "Show a realistic growth plan aligned with the company's direction."),
  Q("HR","Experienced","Hard","HR","Tell me about a conflict in your team and how you handled it.",
    [["conflict","disagreement"],["listen","understand"],["communicate","resolve"],["result","relationship"]],
    "Listen first, communicate respectfully, resolve with data, preserve the relationship."),
];


// ---- All-fields question packs (every profession can practice) ----
const FIELD_PACKS = {
  "Data Science": [["What is the difference between supervised and unsupervised learning?",["supervised","labelled","labeled"],["unsupervised","clustering","no labels"],["example","classification","regression"]],
    ["Explain overfitting and how you prevent it.",["overfitting","memorize","training data"],["cross-validation","regularization"],["test data","generalize"]],
    ["Which tools do you use for data analysis and visualization?",["python","pandas","sql"],["visualization","tableau","power bi","matplotlib"],["cleaning","eda"]]],
  "Full Stack Development": [["Explain how a web application works from browser to database.",["browser","request","http"],["server","api","backend"],["database","response"]],
    ["What is REST API and which HTTP methods do you use?",["rest","stateless"],["get","post","put","delete"],["json","status code"]],
    ["How do you secure a web application?",["authentication","jwt","session"],["validation","sql injection","xss"],["https","hashing","password"]]],
  "Digital Marketing": [["What is SEO and how do you improve a website ranking?",["seo","search engine","keywords"],["content","backlinks"],["analytics","traffic","ranking"]],
    ["Difference between organic and paid marketing?",["organic","free","seo","content"],["paid","ads","ppc","budget"],["roi","conversion"]],
    ["How do you measure a campaign's success?",["kpi","ctr","conversion"],["analytics","google analytics"],["roi","cost per lead"]]],
  "Finance & Accounting": [["Explain balance sheet, profit and loss, and cash flow.",["balance sheet","assets","liabilities"],["profit and loss","revenue","expenses"],["cash flow","inflow","outflow"]],
    ["What is GST and how is it filed?",["gst","goods and services tax"],["input tax credit","itc"],["return","gstr","filing"]],
    ["How do you ensure accuracy in accounting?",["reconciliation","tally"],["audit","verification"],["documentation","records"]]],
  "Healthcare / Nursing": [["How do you handle a medical emergency patient?",["assess","abc","airway","breathing"],["vital signs","call doctor"],["calm","protocol","documentation"]],
    ["Explain infection control practices.",["hand hygiene","sanitize"],["ppe","gloves","mask"],["sterilization","waste disposal"]],
    ["How do you communicate with a worried patient family?",["empathy","listen"],["clear","simple language"],["update","doctor","support"]]],
  "Mechanical Engineering": [["Explain the working of a four-stroke engine.",["intake","compression"],["power","exhaust"],["piston","crankshaft"]],
    ["What is thermodynamics and its first law?",["energy","heat","work"],["conservation","first law"],["system","surroundings"]],
    ["Which CAD tools do you know and what did you design?",["autocad","solidworks","catia"],["design","drawing","model"],["project","example"]]],
  "Civil Engineering": [["What is RCC and why is steel used in concrete?",["reinforced","concrete","steel"],["tensile","compressive"],["strength","durability"]],
    ["Explain types of foundations.",["shallow","deep","pile"],["soil","load"],["footing","raft"]],
    ["How do you ensure quality and safety on site?",["quality","testing","cube test"],["safety","ppe","helmet"],["supervision","checklist"]]],
  "Electrical Engineering": [["Difference between AC and DC current?",["alternating","ac"],["direct","dc"],["transmission","battery","example"]],
    ["What is a transformer and how does it work?",["transformer","voltage","step up","step down"],["electromagnetic induction","coil"],["core","efficiency"]],
    ["Explain three-phase power supply.",["three phase","415","voltage"],["balanced","load"],["motor","industrial"]]],
  "Teaching / Education": [["How do you make a difficult topic easy for students?",["example","simple","real life"],["activity","interactive"],["check understanding","questions"]],
    ["How do you handle a weak or distracted student?",["patience","support"],["personal attention","motivate"],["parents","feedback"]],
    ["How do you assess student learning?",["test","quiz","assessment"],["feedback","improvement"],["observation","participation"]]],
  "Sales & BPO": [["How do you handle an angry customer?",["listen","empathy","sorry"],["understand","problem"],["solution","follow up"]],
    ["How do you convince a customer to buy?",["need","benefit"],["trust","value"],["objection","close"]],
    ["Tell me how you achieve your targets.",["target","plan","daily"],["follow up","pipeline"],["team","result"]]],
  "General / Fresher": [["Tell me about yourself and your strengths.",["background","education"],["strength","skill"],["goal","career"]],
    ["Why do you want this job?",["interest","company"],["skills","match"],["learn","grow"]],
    ["What are your hobbies and what do you learn from them?",["hobby","interest"],["learn","discipline","teamwork"],["example"]]],
};
for (const [field, qs] of Object.entries(FIELD_PACKS)) {
  for (const [question, ...concepts] of qs) {
    QUESTIONS.push(Q(field, "Fresher", "Easy", "Technical", question, concepts,
      "A strong answer covers: " + concepts.map(c => c[0]).join(", ") + "."));
    QUESTIONS.push(Q(field, "Intermediate", "Medium", "Technical", question, concepts,
      "A strong answer covers: " + concepts.map(c => c[0]).join(", ") + "."));
  }
}

function pickQuestions({ type, level, domain, difficulty, count }) {
  let pool = QUESTIONS.filter(q =>
    (type === "Mixed" || q.type === type) &&
    (q.domain === domain || q.domain === "HR" && (type !== "Technical")));
  if (type === "Technical") pool = QUESTIONS.filter(q => q.domain === domain);
  if (type === "HR") pool = QUESTIONS.filter(q => q.domain === "HR");
  if (type === "Mixed") pool = [...QUESTIONS.filter(q => q.domain === domain), ...QUESTIONS.filter(q => q.domain === "HR")];
  const score = q =>
    (q.level === level ? 2 : 0) + (q.difficulty === difficulty ? 2 : 0) + Math.random();
  pool.sort((a, b) => score(b) - score(a));
  const chosen = pool.slice(0, Math.min(count, pool.length));
  return chosen.map((q, i) => ({ id: i + 1, ...q }));
}
module.exports = { QUESTIONS, pickQuestions };
