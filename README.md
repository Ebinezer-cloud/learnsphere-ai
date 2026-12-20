# ⚡ CodeAtlas – AI-Powered Codebase Intelligence Platform

**Understand. Visualize. Analyze. Improve.**

CodeAtlas is an intelligent codebase exploration platform designed to help developers understand complex software projects. It analyzes source code, maps project architecture, visualizes dependencies, identifies potential security risks, explores APIs and databases, and generates technical documentation.

Powered by Python static analysis and Groq AI, CodeAtlas transforms unfamiliar repositories into interactive, understandable software architectures.

---

## 🚀 Key Features

### 📂 Project Import & Analysis
- Import GitHub repositories using repository URLs.
- Analyze private repositories using GitHub authentication.
- Upload ZIP project archives.
- Scan local project folders.
- Automatically detect programming languages.
- Extract project structure and source files.
- Skip unnecessary folders and oversized files.

### 🏗️ Architecture Visualization
- Interactive project architecture map.
- Folder-level architecture visualization.
- Drill down into individual source files.
- Visualize relationships between project components.
- Explore connections between different modules.

### 🔗 Dependency & Call Graph
- Visualize file-to-file dependencies.
- Identify imported modules and packages.
- Generate function call graphs.
- Explore function relationships.
- Detect circular dependencies.
- Identify heavily depended-on files.

### 🤖 AI Code Assistant
- Groq-powered codebase question answering.
- Context-aware source code explanations.
- Search relevant code excerpts.
- Reference source file locations.
- Follow-up conversations with previous context.
- Local keyword-based code search without AI.
- Switch between Local and Online modes.

### 🛡️ Code Quality & Risk Analysis
- Detect potential hard-coded secrets.
- Identify possible SQL injection patterns.
- Find suspicious security patterns.
- Analyze code complexity.
- Identify circular dependencies.
- Generate file-level risk scores.
- Classify findings by severity.
- Highlight potentially problematic source files.

### ⚡ API & Database Explorer
- Automatically discover API routes.
- Identify HTTP methods and endpoint paths.
- Detect database tables and models.
- Explore database columns and data types.
- Connect detected routes and models to source files.

### 🎯 Change Impact Analysis
- Analyze the impact of changing a source file.
- Identify dependent files.
- Trace affected components.
- Discover related test files.
- Identify potentially affected API routes.
- Estimate the scope of a code change.

### 📚 Automatic Documentation
- Generate project documentation.
- Extract project architecture information.
- Summarize languages and dependencies.
- Document detected API routes.
- Generate documentation in Markdown.
- Optionally generate AI-written project overviews.

### 🔄 Multi-Repository Comparison
- Load multiple repositories.
- Compare project statistics.
- Compare programming language distribution.
- Identify shared external packages.
- Compare codebase size and complexity.

### 📊 Report Generation & Export
- HTML analysis reports.
- Markdown reports.
- CSV security findings.
- JSON analysis exports.
- Generated project documentation.
- PDF reports through browser Print → Save as PDF.

---

## 🧠 AI Operating Modes

### 1. Local Mode

<code>No API key required</code>

- Runs code analysis locally.
- Provides keyword-based code search.
- Displays architecture and dependency graphs.
- Generates quality and risk findings.
- Generates documentation.
- Keeps source code on your computer.

### 2. Online Mode – Groq AI

- Uses Groq API for intelligent code explanations.
- Answers questions using relevant repository context.
- Explains complex functions and architecture.
- Provides contextual programming assistance.
- Supports follow-up questions.
- Uses pattern-based secret redaction before sending selected code excerpts.

**Default AI Model:** `openai/gpt-oss-120b`

The model can be changed through Settings.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python 3.10+ |
| Frontend | HTML5, CSS3, JavaScript |
| Server | Python HTTP Server |
| Code Analysis | Python AST |
| Multi-language Parsing | Pattern-based Static Analysis |
| AI Integration | Groq API |
| AI Model | GPT-OSS 120B (default) |
| Repository Integration | GitHub REST API |
| Visualization | HTML5 Canvas |
| Data Processing | Python Standard Library |
| Testing | Python unittest |
| Storage | In-memory project storage, SessionStorage |

---

## 🌐 Supported Programming Languages

CodeAtlas supports source-code analysis across multiple programming languages.

- Python
- JavaScript
- TypeScript
- Java
- Kotlin
- Go
- Rust
- C
- C++
- C#
- Ruby
- PHP
- Swift
- Vue
- Svelte

Additional project file formats include SQL, HTML, CSS, SCSS, Shell, JSON, YAML, TOML, XML, Markdown, Dockerfile, Makefile and Gradle.

**Note:** Python has AST-based parsing. Other languages use pattern-based parsing, so analysis depth and accuracy vary.

---

## 📂 Project Structure

```text
CodeAtlas/
│
├── codeatlas/
│   ├── __init__.py
│   ├── ingest.py
│   ├── parsers.py
│   ├── analyze.py
│   ├── ai.py
│   ├── reports.py
│   └── server.py
│
├── static/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── graph.js
│
├── sample_project/
│   ├── app/
│   │   ├── auth.py
│   │   ├── api.py
│   │   ├── orders.py
│   │   └── db.py
│   │
│   ├── web/
│   │   ├── client.js
│   │   └── cart.js
│   │
│   ├── requirements.txt
│   └── test_orders.py
│
├── tests/
│   └── test_codeatlas.py
│
├── .env.example
├── .gitignore
├── run.py
├── start.bat
├── start.sh
└── README.md
```

### Important Modules

| File | Responsibility |
|---|---|
| `ingest.py` | GitHub, ZIP and local folder importing |
| `parsers.py` | Source code parsing and extraction |
| `analyze.py` | Dependency graphs, call graphs, risk analysis and change impact |
| `ai.py` | Local code search, context selection, secret redaction and Groq integration |
| `reports.py` | Documentation, reports and repository comparison |
| `server.py` | HTTP server and application API |
| `app.js` | Main frontend application and navigation |
| `graph.js` | Interactive architecture and dependency visualization |
| `style.css` | Interface styling |

---

## ⚙️ Installation & Setup

### Prerequisites

- Python 3.10 or newer.
- Web browser.
- Internet connection for GitHub and Groq features.

**No additional Python packages or npm packages are required to run CodeAtlas.**

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/CodeAtlas.git
```

```bash
cd CodeAtlas
```

### 2. Configure Groq API (Optional)

Get your API key:

https://console.groq.com/keys

Create a `.env` file in the project root.

Copy the configuration:

```env
GROQ_API_KEY=your_groq_api_key

GITHUB_TOKEN=

GROQ_MODEL=openai/gpt-oss-120b
```

Alternatively, enter your Groq API key through the application's Settings page.

**Security:** Never upload your `.env` file or expose API credentials publicly.

### 3. Run CodeAtlas

**Windows:**

Double-click:

```text
start.bat
```

**Linux / macOS:**

```bash
chmod +x start.sh
./start.sh
```

**Alternative:**

```bash
python run.py
```

### 4. Access the Application

```text
http://127.0.0.1:8765
```

The browser opens automatically when the server starts.

Click **LOAD DEMO PROJECT** to explore CodeAtlas without importing another repository.

---

## 📖 How to Use

### Step 1 – Import a Codebase

Choose one of the available options:

- GitHub repository URL.
- ZIP project archive.
- Local project folder.
- Built-in demo project.

### Step 2 – Explore the Overview

View project statistics, programming languages, file counts, functions, dependencies and potential risks.

### Step 3 – Visualize Architecture

Open Architecture to explore project folders and their relationships.

### Step 4 – Explore Dependencies

Use Dependency Graph and Call Graph to understand how source files and functions connect.

### Step 5 – Ask the AI Assistant

Switch to Online mode and configure your Groq API key to ask questions about your repository.

### Step 6 – Analyze Quality & Risks

Explore potential security issues, complexity indicators and file-level risk scores.

### Step 7 – Analyze Change Impact

Select a file or function to discover affected components and related tests.

### Step 8 – Generate Documentation

Generate project documentation and export your analysis reports.

---

## 🔌 Application API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/status` | Check configuration and loaded projects |
| GET | `/api/project` | Retrieve project analysis |
| GET | `/api/source` | Retrieve a source file |
| GET | `/api/impact` | Analyze change impact |
| GET | `/api/docs` | Generate project documentation |
| GET | `/api/compare` | Compare repositories |
| GET | `/api/export` | Export analysis reports |
| POST | `/api/load/github` | Import GitHub repository |
| POST | `/api/load/zip` | Import ZIP archive |
| POST | `/api/load/folder` | Import local folder |
| POST | `/api/load/sample` | Load demonstration project |
| POST | `/api/ask` | Ask the codebase assistant |

---

## 🧪 Automated Testing

CodeAtlas includes automated tests using Python's built-in `unittest` framework.

Run:

```bash
python -m unittest discover tests -v
```

The test suite covers:

- Dependency detection.
- Function call relationships.
- API and database discovery.
- Secret redaction.
- SQL injection pattern detection.
- Change-impact analysis.
- Circular dependency detection.
- Invalid source file handling.
- Documentation and report generation.
- Repository URL validation.
- ZIP import security.
- GitHub repository importing.
- Groq API communication.
- Server request protections.
- Application API workflows.

**Current project test result: 17 tests passed.**

---

## 🔐 Security & Privacy

- The server binds exclusively to `127.0.0.1`.
- Source code is analyzed without executing it.
- ZIP archives are processed in memory.
- ZIP path traversal is rejected.
- Symbolic links are skipped during folder scanning.
- Cross-site POST requests are protected using a custom request header.
- Host validation helps prevent DNS rebinding.
- Likely secrets are redacted before sending selected code excerpts to Groq.
- Environment files are excluded from Git tracking.
- Project data is stored in memory and cleared when the server stops.

**Important:** Secret redaction is pattern-based and cannot guarantee removal of every sensitive value. Review source code before enabling Online mode. Do not expose the local server to an untrusted network.

---

## ⚠️ Limitations

- Python receives the strongest static analysis through AST parsing.
- Other programming languages use approximate pattern-based parsing.
- Dynamic function calls and some cross-file method calls may not appear in call graphs.
- Risk findings are potential issues, not confirmed vulnerabilities.
- CodeAtlas is not a replacement for a professional security scanner.
- Repository imports are limited by file count and size restrictions.
- Projects are not persisted after the server stops.
- Groq features require internet access and a valid API key.
- GitHub access may be affected by API rate limits.

---

## 🔮 Future Enhancements

- Interactive 3D architecture visualization.
- Advanced code dependency tracing.
- AI-powered automated debugging.
- GitHub commit and branch analysis.
- Real-time code change monitoring.
- Advanced vulnerability detection.
- Code complexity optimization recommendations.
- AI-powered refactoring suggestions.
- Team-based repository analysis.
- Persistent project history.

---

## 📜 License

See the [LICENSE](LICENSE) file for licensing information.

---

## 👨‍💻 Author

**Ebinezer Jeba Samuel**

Aspiring Software Engineer | AI & ML Enthusiast | Full-Stack Developer

- GitHub: https://github.com/Ebinezer-cloud
- LinkedIn: https://www.linkedin.com/in/ebinezer-n-ab8b61392/
- LeetCode: https://leetcode.com/u/6UPtksX3aM/

---

<p align="center">
  <b>⚡ CodeAtlas</b>
  <br/>
  Understand. Visualize. Analyze. Improve.
  <br/>
  <i>Turning complex codebases into understandable architectures.</i>
</p>
