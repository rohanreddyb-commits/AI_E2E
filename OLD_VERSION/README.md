# Agentic E2E Testing Platform

An advanced, local-first AI-driven end-to-end testing platform. It automates testing workflows by crawling web pages, analyzing DOM and visual layouts using computer vision (YOLOv8), inferring test scenarios via local Large Language Models (LLM), executing browser automation using Playwright, and providing real-time diagnostics on a sleek, interactive dashboard.

---

## 🚀 Key Features

*   **Dual-Engine Page Discovery**: Integrates standard HTML DOM scraping and HAR network capture with a **YOLOv8 computer vision model** to identify custom buttons, canvas widgets, and elements that typical DOM scrapers miss.
*   **AI-Driven Scenario Generation**: Leverages a local LLM (Qwen) to analyze page outlines, interactive nodes, and scopes to dynamically generate target E2E test scenarios.
*   **Playwright Test Execution**: Asynchronously sequences browser actions with adjustable pacing (`slow_mo`) and captures full-page screenshots upon failure.
*   **Real-Time Live Sweep Dashboard**: Streams console logs and hierarchical test trees directly to a Next.js frontend within 200ms using WebSockets.
*   **AI Chat Assistant & RCA Diagnostics**: Conducts automated Root Cause Analysis (RCA) on failed runs to identify misaligned CSS tokens or broken text strings, and includes an interactive chat interface to query test histories or queue new sweeps.

---

## 🛠️ Architecture & Tech Stack

```mermaid
graph TD
    Client[Next.js Frontend] <-->|REST API / WebSockets| Server[FastAPI Backend]
    Server -->|Browser Automation| Playwright[Playwright Engine]
    Server -->|Local LLM Reasoning| Ollama[Ollama LLM Engine]
    Playwright -->|Screenshots| YOLO[YOLOv8 Element Detector]
    YOLO -->|Visual Detections| Server
```

*   **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Zustand (state management).
*   **Backend**: FastAPI, Python, Playwright, Uvicorn, Pillow.
*   **Machine Learning**: PyTorch, Ultralytics YOLOv8 (for visual object detection).
*   **Local LLM Engine**: Ollama (running Qwen2.5-Coder).

---

## 📁 Repository Directory Structure

```
unisys_/
├── files/                      # Project Specifications & Requirements
├── Python_ML_Training/         # YOLOv8 Training Setup & Dataset
│   ├── archive-UI/             # UI elements dataset (train/val/test splits)
│   ├── train.py                # CPU/GPU resilient training execution script
│   └── UI-Elements-Detection.ipynb # Interactive Jupyter Notebook
├── backend/                    # FastAPI Server
│   ├── main.py                 # Application entrypoint
│   ├── models/                 # Pydantic validation models & deployed best.pt
│   ├── routers/                # REST and WebSocket endpoints
│   ├── services/               # Discovery, Executor, Reporter, and Audits
│   └── requirements.txt        # Backend python dependencies
├── frontend/                   # Next.js Client
│   ├── app/                    # Next.js App Router layouts & pages
│   ├── components/             # Reusable UI controls, terminals, & chat panels
│   └── package.json            # Node project configuration
└── README.md                   # Project documentation (this file)
```

---

## ⚙️ Setup & Installation

### Prerequisite: Set up Local LLM (Ollama)
1. Download and install [Ollama](https://ollama.com).
2. Pull the Qwen model:
   ```bash
   ollama pull qwen2.5-coder:7b
   ```
3. Verify Ollama is running locally at `http://localhost:11434`.

### 1. Set Up the Backend
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   .\venv\Scripts\Activate.ps1
   # Or, from Command Prompt:
   .\venv\Scripts\activate.bat
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Install Playwright browser dependencies:
   ```bash
   python -m playwright install chromium
   ```
5. Run the backend server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### 2. Set Up the Frontend
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:3000`.

---

## 🧠 Machine Learning: Training the YOLOv8 Model

The platform uses a trained YOLOv8 model (`best.pt`) in the backend to perform computer-vision sweeps.

To train the model on the Web UI Elements dataset:
1. Ensure your virtual environment is active.
2. Navigate to the `Python_ML_Training/` directory:
   ```bash
   cd ../Python_ML_Training
   ```
3. Run the training script:
   ```bash
   ..\backend\venv\Scripts\python.exe train.py --epochs 50 --batch 16
   ```
   *Note: The script automatically tests your GPU's CUDA compatibility. Due to native Windows binary limitations with Blackwell GPU architectures (RTX 50-series), the script will fall back to CPU training if necessary to avoid crashes.*

When training completes, the script automatically deploys the best-performing model to `backend/models/best.pt`. The backend will immediately start using the updated model for visual audits on subsequent page crawls.

---

## 🎯 Verification & Usage Workflow

1.  **Configure Sweep**: Open the dashboard at `http://localhost:3000` and configure the URL, slow_mo pace, and testing scopes (UI/UX, Content, Functional, Flow).
2.  **Run E2E Sweep**: Click **Start Sweep**. The backend runs Playwright, saves a viewport screenshot, runs YOLOv8 visual inference, matches coordinates, and triggers scenario generation.
3.  **Approve Test Plan**: Review the AI-generated scenario list on the frontend and click **Execute**.
4.  **Live Monitoring**: Watch real-time terminal outputs and interactive test tree status dots as Playwright progresses through audits.
5.  **Review Bug Diagnostics**: If any step fails, click the generated **Bug Report Card** to inspect failure screenshots, expected vs. actual results, and LLM-recommended CSS/code fixes.
