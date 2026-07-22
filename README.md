<img width="1536" height="768" alt="axiom" src="https://github.com/user-attachments/assets/92722109-1630-448a-b1ec-82187a5debf1" />

# Axiom

<p align="center">
  <b>🚀 An Enterprise AI Platform for Intelligent Document Analysis, Workflow Automation, and Business Productivity.</b>
</p>

<p align="center">
  Built with modern AI engineering practices, Axiom enables organizations to upload internal knowledge, interact with specialized AI agents, and automate business workflows through a clean, production-style SaaS application.
</p>

---

## 🌐 Overview

Axiom is a bilingual (English & Arabic) enterprise AI platform designed for organizations that want to transform internal knowledge into actionable business intelligence.

Instead of acting as a generic chatbot, Axiom provides specialized AI agents capable of understanding company documents, generating reports, drafting professional communications, and assisting employees with day-to-day operational tasks.

The platform demonstrates how Large Language Models can become productive coworkers rather than simple question-answering assistants.

---

## ✨ Key Features

### 🧠 AI Knowledge Assistant

Upload internal knowledge and interact with an AI assistant that understands your organization's documents.

Features:

- Upload PDF, DOCX, TXT and business documents
- Semantic document search
- Context-aware question answering
- Retrieval-Augmented Generation (RAG)
- Grounded responses using uploaded documents
- References specific passages from source documents

---

### 📊 Business Analyst

Transform business reports and data into actionable insights.

Capabilities:

- Analyze uploaded reports and business data
- Explain KPIs
- Identify trends
- Summarize reports
- Generate business insights
- Recommend data-driven actions
- Explain findings using specific numbers and metrics

---

### ⚙️ Operations & Productivity Agent

Automate repetitive business communication and workflow tasks.

Generate structured business artifacts including:

- Professional emails
- Jira-style tickets
- Meeting summaries
- Action plans
- Task lists

The agent uses document context to create relevant and actionable outputs.

---

### 📋 Executive Briefing Agent

Convert large amounts of information into executive-level summaries.

Produces:

- Key findings
- Risks
- Recommendations
- Strategic insights
- Structured executive briefs containing headline findings, key points, and recommended actions

---

## 🤖 The Four Agents

Axiom is built around four specialized AI agents, each designed for a specific enterprise workflow:

| Agent | ID | What it does |
|---|---|---|
| **Knowledge Assistant** | `knowledge` | Answers questions about uploaded documents; quotes or references specific passages |
| **Business Analyst** | `analyst` | Analyzes tabular/report data, identifies trends, explains KPIs with specific numbers |
| **Ops & Productivity** | `ops` | Drafts structured artifacts — emails, Jira-style tickets, task lists, meeting summaries — from document context |
| **Executive Briefing** | `exec_briefing` | Synthesizes across all documents into a structured brief: headline finding, key points, risks, recommended actions |

---

### 🏢 Enterprise Experience

Designed with real-world business requirements in mind:

- Secure authentication
- User document isolation
- Activity history
- Modern SaaS interface
- Dark mode
- Fully responsive design
- English / Arabic support (RTL)

---

# 🎥 Demo

> *(Replace these placeholders with screenshots or GIFs)*

| Dashboard | AI Chat |
|-----------|---------|
| <img width="1366" height="768" alt="dashboard" src="https://github.com/user-attachments/assets/f1b53ecf-6920-4e0d-800b-9716a48ab25e" /> | <img width="1366" height="768" alt="agents" src="https://github.com/user-attachments/assets/96b5ef6d-36a0-4765-b1d9-4fa8c9a6aee0" /> |

---

# 🏗️ Architecture

```
                    ┌────────────────────┐
                    │     React UI       │
                    └─────────┬──────────┘
                              │
                    REST API / JWT
                              │
                    ┌─────────▼──────────┐
                    │      FastAPI       │
                    └─────────┬──────────┘
                              │
                 ┌────────────┴────────────┐
                 │                         │
          AI Agent Router          Authentication
                 │
     ┌───────────┼────────────┐
     │           │            │
Knowledge   Business     Operations
 Assistant   Analyst        Agent
                 │
          Executive Agent
                 │
          Retrieval Pipeline
                 │
        Gemini Embeddings + LLM
                 │
            PostgreSQL Storage
```

---

# 🛠️ Technology Stack

## Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS
- React i18next

## Backend

- FastAPI
- SQLAlchemy
- PostgreSQL
- JWT Authentication

## AI

- Google Gemini
- Gemini Embeddings
- Retrieval-Augmented Generation (RAG)
- Cosine Similarity Retrieval

## Deployment

- Docker (recommended)
- Production-ready architecture

---

# 📂 Project Structure

```
Axiom/
│
├── backend/
├── frontend/
├── docs/
├── tests/
├── docker-compose.yml
├── Makefile
├── README.md
└── .env.example
```

---

# 🚀 Running Locally

## Prerequisites

- Python 3.13+
- Node.js 18+
- PostgreSQL
- Gemini API Key

---

## Environment Variables

Create a `.env` file.

| Variable | Description |
|-----------|-------------|
| DATABASE_URL | PostgreSQL connection |
| JWT_SECRET | JWT signing key |
| SESSION_SECRET | Session secret |
| GEMINI_API_KEY | Google Gemini API Key |

---

## Backend

```bash
uv sync

alembic upgrade head

uvicorn backend.main:app --reload
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

---

## 🧪 Tests

Backend

```bash
pytest
```

Frontend

```bash
npx playwright test
```

---

# 🧩 Design Decisions

This project intentionally prioritizes architectural clarity and realistic enterprise workflows over excessive complexity.

Current implementation choices include:

- JSON-based embedding storage in PostgreSQL
- NumPy cosine similarity retrieval
- Structured AI outputs for workflow generation
- Modular agent architecture
- Single-tenant authentication

Each subsystem has been designed so production alternatives (pgvector, Pinecone, Jira integration, RBAC, etc.) can be introduced without major architectural changes.

---

# 🔮 Future Improvements

Potential production enhancements include:

- pgvector integration
- Multi-tenant organizations
- Role-Based Access Control (RBAC)
- Live Jira integration
- Slack & Microsoft Teams integration
- Email automation
- Workflow builder
- Background task queues
- Audit logging
- Streaming LLM responses

---

# 💡 Why This Project?

Axiom was built as a portfolio project to demonstrate modern AI engineering beyond simple chatbots.

It combines:

- Full-stack development
- AI application engineering
- Retrieval-Augmented Generation
- Enterprise UX
- Multilingual support
- Prompt engineering
- Secure authentication
- SaaS architecture

The objective was to build a realistic internal enterprise platform that showcases how AI agents can improve organizational productivity rather than simply answering questions.

---

# 📄 License

MIT License

Copyright (c) 2026 Ali Farhat

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

# 👤 Author

**Ali Farhat**

Computer & Communication Engineer | AI & Data Engineer

GitHub: https://github.com/AliFarhat101

LinkedIn: https://www.linkedin.com/in/ali-farhat101/
