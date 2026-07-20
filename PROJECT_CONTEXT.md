# Project Overview

## Purpose
The Unisys Agentic E2E Testing Platform is an AI-powered, self-healing end-to-end testing system that automatically discovers web applications, generates Playwright test specs, executes them, and repairs broken selectors in real-time — eliminating manual test maintenance.

## Goal
To bridge the gap between software requirements and executable test coverage by providing a fully autonomous testing workflow that encompasses discovery, planning, compilation, execution, healing, and reporting.

## Tech Stack
**Backend (backend_node):**
- Runtime: Node.js + TypeScript (tsx)
- Web Framework: Express 5
- Database: PostgreSQL (pg)
- Browser Automation: Playwright MCP (@playwright/mcp)
- LLM Integration: Ollama (Qwen 2.5) via OpenAI-compatible API with NVIDIA fallback
- ML Risk Scoring: ONNX Runtime Node (RandomForest model)
- Real-time Streaming: WebSockets (ws)
- Security: Helmet, CORS, express-rate-limit
- Schema Validation: Zod

**Frontend (Frontend_node):**
- Framework: Next.js 16 (App Router)
- UI Library: React 19
- State Management: Zustand
- Data Fetching: SWR
- Icons: Lucide React
- Styling: Tailwind CSS
- UI Components: Shadcn/ui

## Architecture

### Frontend Architecture
- **Next.js App Router** for server-side rendering and routing
- **Component-based UI** with reusable components in `/components`
- **State Management** using Zustand for global application state
- **Data Fetching** using SWR for API communication with automatic caching
- **Responsive Design** with Tailwind CSS and shadcn/ui components

### Backend Architecture
```
+------------------------------------------------------------------+
|                     Frontend (Next.js 16)                        |
|  Landing Page -> Projects -> Requirements -> Workflows -> Reports|
|                  WebSocket Live Log Streaming                    |
+---------------------------+--------------------------------------+
                            |  HTTP / REST (Port 8000)
                            |  WebSocket (Port 8001)
+---------------------------v--------------------------------------+
|                  Backend API (Express + TypeScript)              |
|                                                                  |
|  +-----------+  +-------------+  +---------------------------+  |
|  | Discovery |  | Spec Writer |  |   Test Executor           |  |
|  | Service   |  | (Qwen LLM)  |  |   (Playwright child proc) |  |
|  +-----+-----+  +-------------+  +---------------------------+  |
|        |                                                         |
|  +-----+--------------------------------------------------------+|
|  |            Self-Healing Engine Pipeline                      ||
|  | IntentEngine -> DOMEngine -> LLM Candidates -> Verification ||
|  +-------------------------------------------------------------+|
|                                                                  |
|  +------------------+   +-------------------+                   |
|  |  PostgreSQL DB   |   |  Playwright MCP   |                   |
|  |  (Projects,      |   |  (Browser         |                   |
|  |   Runs, Tests)   |   |   Automation)     |                   |
|  +------------------+   +-------------------+                   |
+------------------------------------------------------------------+
```

### API Layer
RESTful API endpoints organized by resource:
- **Projects**: CRUD operations, discovery triggering, resync
- **Requirements**: Import, parsing, analysis of software requirements
- **Test Plans**: Generated test plans based on requirements
- **Test Cases**: Individual test cases within test plans
- **Workflows**: Visual workflow definitions that compile to Playwright specs
- **Runs**: Test execution tracks and scheduling
- **Reports**: Execution reports, screenshots, logs, and AI-generated insights
- **Health**: System health checks and monitoring

### Business Layer
Services that encapsulate core business logic:
- **Discovery Service**: Web crawler that maps application structure
- **Spec Writer Service**: LLM-powered conversion of workflows to Playwright tests
- **Healing Engine**: Multi-stage self-healing system for broken selectors
- **Test Executor**: Orchestrates Playwright test execution
- **Reporter Service**: Generates comprehensive test reports with AI insights
- **Learning Engine**: ML-based improvement of healing strategies over time

### Database Layer
PostgreSQL database with the following key tables:
- **projects**: Stores project metadata and configuration
- **project_auth_configs**: Encrypted authentication configurations
- **project_requirements**: Imported requirement specifications
- **requirement_analysis**: Parsed and analyzed requirements
- **test_plans**: Generated test plans
- **test_cases**: Individual test cases
- **workflows**: Visual workflow definitions
- **runs**: Test execution records
- **run_test_cases**: Mapping of test cases to runs
- **test_case_reports**: Detailed results per test case
- **consolidated_reports**: Aggregated run results
- **healed_selectors_history**: History of self-healed selectors for learning

### Authentication
- **Project-level authentication**: Each project can have its own auth config
- **Supported types**: Basic auth, bearer tokens, API keys, OAuth2
- **Encryption**: Auth configs are encrypted at rest using AES encryption
- **Middleware**: Express middleware handles auth validation for protected endpoints

### Authorization
- **Role-based access**: Not fully implemented in current version
- **Project ownership**: Tracks owner and team for each project
- **Resource scoping**: All API endpoints are scoped to specific projects via URL parameters

### Caching
- **SWR (Client-side)**: Automatic data fetching and caching in frontend
- **Database indexing**: Strategic indexes on frequently queried columns
- **Query optimization**: Prepared statements and connection pooling
- **Asset serving**: Static reports served efficiently via Express static middleware

### Logging
- **Console logging**: Structured console output with timestamps and contexts
- **WebSocket streaming**: Real-time log streaming to frontend via WebSocket
- **File logging**: Test execution logs, screenshots, and videos stored in reports directory
- **Error tracking**: Centralized error handling with stack trace capture

### Configuration
- **Environment variables**: Managed via `.env` file with `.env.example` template
- **Database configuration**: PostgreSQL connection parameters
- **LLM configuration**: NVIDIA API keys, Ollama host and model settings
- **Service ports**: HTTP (8000) and WebSocket (8001) ports configurable
- **Feature flags**: Environment-based toggles for experimental features

### Dependency Injection
- **Service instantiation**: Services instantiated as singletons where appropriate
- **Database connection**: Shared PostgresBridge instance throughout application
- **LLM client**: Shared AI utility for NVIDIA/Ollama fallback logic
- **Healing pipeline**: Singleton healing engine instance reused across healings

### Error Handling
- **Centralized error handling**: Express error middleware catches unhandled errors
- **Service-level error handling**: Individual services catch and log errors appropriately
- **HTTP error responses**: Consistent JSON error format with status codes
- **Logging**: Errors logged to console and persisted in test reports when applicable