# AI ENGINE CONTEXT: ARCHITECTURE DOCUMENTATION
## Permanent Architecture Document for AI Engines

This document provides a comprehensive analysis of the three core AI engines:
1. AI Test Generator
2. AI Test Executor  
3. AI Self-Healing Engine (Highest Priority)

It serves as the single source of truth for understanding, extending, and improving the AI-native testing platform.

---

# SECTION 1: SYSTEM OVERVIEW

## Complete Testing Pipeline Workflow

The AI-powered testing platform operates through a series of interconnected phases:

### 1. Discovery Phase
- **Purpose**: Analyze the target application to understand its structure, elements, and behavior
- **Primary Component**: Discovery service (`backend_node/server/services/discovery.ts`)
- **Process Flow**:
  1. Navigate to the target URL using programmatic browser automation (MCP)
  2. Handle authentication if required (manual, JWT, or SSO)
  3. Capture the accessibility tree and DOM snapshot
  4. Extract and categorize interactive elements (buttons, forms, links, etc.)
  5. Apply machine learning-based risk assessment to elements
  6. Classify elements into functional groups (search, authentication, shopping cart, etc.)
  7. Generate and return a discovery model containing the UI map and risk evaluation

### 2. Requirements Processing
- **Purpose**: Transform unstructured requirements into structured QA analysis
- **Primary Component**: Requirement Analyzer (`backend_node/server/services/requirementAnalyzer.ts`)
- **Process Flow**:
  1. Accept raw requirements text via API or user interface
  2. Process the text using a Large Language Model (LLM) constrained by a predefined JSON schema
  3. Extract key components: modules, features, actors, roles, business rules, edge cases, dependencies, integrations, validations, and error scenarios
  4. Return structured analysis suitable for test planning purposes

### 3. Test Plan Generation
- **Purpose**: Create a comprehensive QA test plan by synthesizing discovery results and requirements analysis
- **Primary Component**: Plan Generator (`backend_node/server/services/planGenerator.ts`)
- **Process Flow**:
  1. Merge the application discovery model with the structured requirements analysis
  2. Generate a test plan in JSON format that includes test cases, priorities, and types
  3. Support various test suite categories (smoke testing, regression testing, core feature testing, etc.)
  4. Produce structured test cases that are ready for conversion into executable workflows

### 4. Workflow Generation (Visual Test Design)
- **Purpose**: Convert abstract test cases into visual, executable workflows
- **Primary Component**: Workflow generator (integrated within planGenerator.ts)
- **Process Flow**:
  1. Transform each test case into a visual workflow composed of discrete blocks
  2. Support multiple block types: navigation, clicking, text input, verification, waiting, screenshots, and custom actions
  3. Each block contains essential information: target selector, input value (if applicable), descriptive text, and validation criteria
  4. Persist workflows as JSON structures in the database for later processing

### 5. Test Generation (AI Test Generator)
- **Purpose**: Transform visual workflows into executable Playwright test scripts with self-healing capabilities
- **Primary Component**: Spec Writer (`backend_node/server/services/specWriter.ts`)
- **Process Flow**:
  1. Compile workflow blocks into TypeScript code that uses the Playwright testing framework
  2. Integrate self-healing functionality by wrapping all user actions with the `executeActionWithHealing` function
  3. Implement automatic handling of common pop-ups and consent dialogs
  4. Generate test files and place them in the directory structure: `generated-tests/run-{runId}/`
  5. Prepare the generated TypeScript files for subsequent compilation to JavaScript

### 6. Test Execution (AI Test Executor)
- **Purpose**: Execute the generated test scripts while providing self-healing capabilities and real-time monitoring
- **Primary Component**: Executor Service (`backend_node/server/services/executor.ts`)
- **Process Flow**:
  1. Manage a queue of test runs awaiting execution
  2. Launch Playwright test processes as child processes with appropriate configuration
  3. Configure Playground to use custom receivers (line format for console output, JSON for detailed results)
  4. Establish real-time communication channels via WebSocket for transmitting logs, console output, network activity, and screen recordings
  5. Implement intelligent retry mechanisms for unstable or flaky tests using exponential backoff strategies
  6. Integrate tightly with the self-healing engine to automatically address element locator failures during test execution
  7. Update the test run status in the database and ensure all artifacts (logs, screenshots, videos) are properly stored

### 7. AI Self-Healing Engine (Core Innovation)
- **Purpose**: Automatically recover from test failures caused by changes in the user interface without requiring manual test updates
- **Primary Components**: Healing Engine system (`backend_node/server/services/healing-engine/`)
- **Process Flow**:
  1. **Failure Detection**: Triggered when a Playwright action times out or fails to execute
  2. **Context Preservation**: Capture essential information about the failed action including the selector that failed, the type of action attempted, any associated values, and contextual information about the test step
  3. **DOM Stabilization**: Wait for network inactivity and retrieve a clean snapshot of the current page state
  4. **Intent Analysis**: Determine the business objective behind the failed action rather than focusing solely on the technical selector that failed
  5. **Semantic Page Analysis**: Generate a detailed semantic model of the current page state including all interactive elements and their attributes
  6. **Historical Reference Check**: First consult a database of previously successful healing attempts for identical or similar problems
  7. **Candidate Generation**: When historical data doesn't provide a solution, generate potential alternative selectors using both heuristic algorithms and Large Language Model reasoning
  8. **Candidate Evaluation**: Systematically test each candidate solution to verify it correctly accomplishes the intended business objective
  9. **Knowledge Update**: Document both successful and unsuccessful healing attempts to improve future performance
  10. **Execution Resumption**: Either continue test execution with the healed selector or properly document the failure if no solution can be found

### 8. Reporting and Continuous Learning
- **Purpose**: Gather execution results, produce comprehensive reports, and enable system improvement over time
- **Primary Components**: Reporting Service (`backend_node/server/services/reporter.ts`) and Learning Engine
- **Process Flow**:
  1. Aggregate test execution results including pass/fail status, timing information, and resource utilization
  2. Collect auxiliary artifacts such as screenshots, video recordings, console logs, and network traces
  3. Generate detailed HTML reports that provide actionable insights for development teams
  4. Persist successfully healed selectors to a historical database for future reference
  5. Analyze patterns in healing successes and failures to refine the system's heuristics and machine learning models
  6. Provide dashboard visualizations and metrics to help stakeholders understand testing trends and effectiveness

---

# SECTION 2: AI TEST GENERATOR

## Structural Organization

```
backend_node/server/services/
├── discovery.ts              # Orchestrates application discovery and analysis
├── requirementAnalyzer.ts    # Transforms requirements into structured QA analysis
├── planGenerator.ts          # Generates test plans from discovery and requirements
└── specWriter.ts             # Compiles workflows to Playwright tests with healing
    ├── Generates test files in: generated-tests/run-{runId}/
    └── Integrates healing: executeActionWithHealing() wrapper
```

## Key File Responsibilities

### discovery.ts
- **Purpose**: Analyze target application structure and content
- **Key Functions**: 
  - `runDiscovery(url, authConfig)` → DiscoveryModel
  - `parseAccessibilityTree(snapshot)` → Element array
  - Element classification (buttons, forms, links, etc.)
  - ML risk prediction integration

### requirementAnalyzer.ts
- **Purpose**: Convert free-form requirements to structured QA analysis
- **Key Functions**:
  - `analyzeRequirements(rawText)` → StructuredJSON
  - LLM-powered extraction using predefined schema
  - Error handling with fallback throwing

### planGenerator.ts
- **Purpose**: Generate comprehensive test plans from inputs
- **Key Functions**:
  - `generateTestPlan(url, discoveryModel, parsedAnalysis, userPrompt)` → TestPlanJSON
  - Workflow generation from test cases
  - Support for multiple test types (UI/UX, content, functional, flow)

### specWriter.ts
- **Purpose**: Compile visual workflows to executable Playwright tests
- **Key Functions**:
  - `compileScenarioToPlaywright(scenario)` → PlaywrightTSCode
  - `generateSpecCode(scenario)` → Promise<string>
  - `writeSpecFile(runId, scenario, code)` → filePath
  - **Critical**: Wraps every action in `executeActionWithHealing()` call

## Dependencies
- **External**: Playwright, MCP (Model Context Protocol), Zod (validation)
- **Internal**: LLM utilities, database models, auth services
- **LLM Integration**: Uses Qwen model via `generateCompletion` utility
- **Database**: Stores discovery models, requirements, test plans, workflows

## Execution Flow
1. Discovery service analyzes target application
2. Requirements processed into structured format
3. Test plan generated combining both inputs
4. Workflows created for each test case
5. Spec writer converts workflows to Playwright tests
6. Tests stored in `generated-tests/run-{id}/` directory
7. Executor picks up tests for execution

## Input/Output Specifications

### Discovery Service
- **Input**: URL, authentication config, project ID
- **Output**: Discovery model with:
  - URL, title, viewport
  - Categorized elements (buttons, forms, links, etc.)
  - Risk-scored elements
  - Network requests

### Requirement Analyzer
- **Input**: Raw requirements text
- **Output**: Structured JSON with:
  - Modules, features, actors, roles
  - Business rules, edge cases, dependencies
  - Validations, integrations, error scenarios

### Plan Generator
- **Input**: Discovery model, requirement analysis, user prompt
- **Output**: Test plan with:
  - Suite type (smoke, regression, etc.)
  - Test cases with title, description, priority, type
  - Preconditions, assertions

### Spec Writer
- **Input**: Test scenario with steps (action, target, value, assertion)
- **Output**: Playwright test file with:
  - Navigation and action commands
  - Self-healing wrapper (`executeActionWithHealing`)
  - Automatic consent handling
  - Error handling and reporting

## Models Used
- **LLM**: Qwen (via `generateCompletion` utility)
- **ML Models**: Feature extractor and risk predictor (in `ml/` directory)
- **Schema Validators**: Zod for input/output validation

## Prompt Templates
### Discovery Phase
Not LLM-heavy; uses DOM analysis and ML models

### Requirement Analysis (`requirementAnalyzer.ts`)
```javascript
const systemPrompt = `You are a QA Architect. Your job is to extract a structured analysis from the provided raw requirements text.
Output strictly valid JSON with no markdown formatting.
Schema: {
  "modules": [{"name": "string", "description": "string"}],
  "features": [{"name": "string", "module": "string", "description": "string"}],
  "actors": [{"name": "string", "description": "string"}],
  "roles": [{"name": "string", "permissions": ["string"]}],
  "permissions": ["string"],
  "business_rules": [{"rule": "string", "context": "string"}],
  "edge_cases": [{"scenario": "string", "impact": "string"}],
  "dependencies": ["string"],
  "integrations": [{"name": "string", "purpose": "string"}],
  "validations": [{"field": "string", "rule": "string"}],
  "error_scenarios": [{"trigger": "string", "expected_behavior": "string"}]
}`;
```

### Test Plan Generation (`planGenerator.ts`)
```javascript
const systemPrompt = `You are an expert QA Architect. 
Your job is to generate a comprehensive QA Test Plan (in strictly valid JSON) based on the application discovery and requirement analysis.
JSON Schema:
{
  "suite_type": "string (e.g. Smoke, Regression, Core Features)",
  "test_cases": [
    {
      "title": "Short descriptive title of the test case",
      "description": "Detailed description of what the test case covers and expected outcomes",
      "priority": "High | Medium | Low",
      "type": "ui_ux | content | functional | flow",
      "happyPath": "boolean",
      "preconditions": ["string"],
      "assertions": ["string"]
    }
  ]
}`;
```

### Test Code Generation (`specWriter.ts`)
Not prompt-based; uses template logic to generate Playwright code with self-healing wrappers.

## Execution Flow Details
1. **Discovery**: MCP browser navigates to URL, extracts DOM/accessibility tree
2. **Analysis**: Elements classified, risks scored, stored as discovery model
3. **Requirements**: Raw text processed into structured QA framework
4. **Planning**: Discovery + requirements combined to generate test plan
5. **Workflows**: Test cases converted to visual block workflows
6. **Code Generation**: Workflows compiled to Playwright tests with healing
7. **Storage**: Tests saved to filesystem for executor

## Validation & Quality Assurance
- **Schema Validation**: Zod used for request/response validation
- **LLM Output Parsing**: JSON.parse with fallback error handling
- **Code Generation**: Template-based with built-in error handling
- **Consent Handling**: Automatic popup dismissal in generated tests
- **Healing Integration**: Every action wrapped in `executeActionWithHealing`

## Fallback Logic & Retries
- **LLM Failures**: Graceful degradation to heuristic-based analysis
- **Discovery Failures**: Fallback to basic DOM extraction
- **Generation Errors**: Detailed logging, fallback to manual workflow editing

## Prompt Engineering Strategy
- **Context Richness**: Includes discovery data, requirements, user intent
- **Structured Output**: Strict JSON schemas with validation
- **Role Assignment**: Clear persona definition (QA Architect, Expert Engineer)
- **Constraint Specification**: Output format, length limits, forbidden patterns
- **Examples**: Implicit through schema definition and constraints

## Semantic Information Preservation
- **Business Intent**: Captured during requirement analysis
- **Element Semantics**: Preserved through accessibility roles, labels, test IDs
- **Context Awareness**: Healing engine maintains step history and business story
- **Traceability**: Links from requirements → test cases → workflows → tests

## Generated Code Quality Assurance
- **Self-Healing Integration**: Every action uses healing-aware wrapper
- **Automatic Waits**: Built-in timeout handling
- **Popup Management**: Consent dialog dismissal in navigation steps
- **Selector Preferences**: Favors semantic selectors (role, label, text) over brittle XPath/CSS
- **Error Handling**: Try/catch blocks with meaningful error messages

## Hallucination Prevention
- **Schema Constraints**: Strict JSON schemas limit LLM creativity to valid structures
- **Validation Layer**: Post-generation validation against expected structure
- **Fallback Mechanisms**: Rule-based alternatives when LLM fails or produces invalid output
- **Human-in-the-Loop**: UI allows manual review and editing of generated tests

## Syntax Error Handling
- **Template-Based Generation**: Most code generated from validated templates
- **Compilation Step**: TypeScript compilation catches syntax errors before execution
- **Runtime Validation**: Playwright provides detailed error messages for debugging

## Playwright Code Quality Assurance
- **Semantic Selectors**: Prefers `getByRole`, `getByLabel`, `getByPlaceholder` over CSS/XPath
- **Explicit Waits**: Uses `waitFor` with appropriate states
- **Error Resilience**: Built-in retry mechanisms for flaky operations
- **Resource Cleanup**: Proper browser context and page cleanup
- **Performance**: Efficient locator strategies, minimal DOM queries

---
