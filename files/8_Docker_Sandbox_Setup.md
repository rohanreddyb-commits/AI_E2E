# Docker & Sandbox Setup — Step by Step
## Unisys Agentic Pentest Module

> **Status:** Complete setup guide for the disposable execution sandbox used by the pentest
> Executor. The container is the security boundary — live pentest commands run here, never on
> the corporate host.

---

### 0. Prerequisites Recap

| Requirement | Why |
| :--- | :--- |
| Windows 10/11 with virtualization enabled (VT-x / AMD-V) | Docker Desktop WSL 2 backend |
| Docker Desktop (per-user install, WSL 2 backend) | Runs the sandbox container |
| Node.js 20+ | Backend + `dockerode` |
| Ollama (or Claude/Codex keys) | The LLM brain |

If Docker Desktop fails with *"virtualisation support wasn't detected"*, enable Intel VT-x /
AMD-V in BIOS/UEFI and ensure Windows features **Virtual Machine Platform** + **Windows
Subsystem for Linux** are on (this may need IT).

---

### 1. Verify Docker Works

```bash
docker run hello-world
```
Expect a "Hello from Docker!" message. If this fails, Docker isn't running — start Docker
Desktop and retry.

Check the daemon and version:
```bash
docker version
docker info
```

---

### 2. Pull the Kali Base Image

```bash
docker pull kalilinux/kali-rolling
```

---

### 3. Build the `pentest-sandbox` Image

Create a file named **`Dockerfile.pentest`** in your project root:

```dockerfile
FROM kalilinux/kali-rolling

# Core pentest toolset (curated, lean). Expand as needed.
RUN apt-get update && apt-get install -y \
    nmap \
    gobuster \
    ffuf \
    sqlmap \
    nikto \
    netcat-traditional \
    curl \
    wget \
    dnsutils \
    whatweb \
    dirb \
    hydra \
    net-tools \
    iputils-ping \
    python3 \
    python3-pip \
    git \
    coreutils \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace
CMD ["/bin/bash"]
```

Build it (takes a few minutes, one-time):
```bash
docker build -t pentest-sandbox -f Dockerfile.pentest .
```

> To install the **full** Kali toolset instead of the curated list, replace the tool list
> with `kali-linux-headless` — but note it is several GB.

---

### 4. Verify the Sandbox Image

```bash
docker run --rm pentest-sandbox nmap --version
docker run --rm pentest-sandbox curl --version
docker run --rm pentest-sandbox ffuf -V
```

Interactive sanity check (optional):
```bash
docker run --rm -it pentest-sandbox /bin/bash
# inside the container:
which nmap sqlmap gobuster
exit
```

---

### 5. How the Backend Uses the Sandbox

The `dockerBackend.ts` execution backend controls this container programmatically. Install
the Node client:

```bash
npm install dockerode
```

**Lifecycle per run:**
1. On run start, create one container from `pentest-sandbox` (long-lived for the run).
2. Each Executor command → `container.exec({ Cmd: ["/bin/bash", "-c", command] })`.
3. Capture stdout / stderr / exit code → trace journal + WebSocket telemetry.
4. On run stop/finish/failure, stop and remove the container (disposable).

**Reference wiring (illustrative):**
```ts
import Docker from "dockerode";
const docker = new Docker(); // talks to the local Docker daemon

// create per-run container
const container = await docker.createContainer({
  Image: process.env.PENTEST_SANDBOX_IMAGE ?? "pentest-sandbox",
  Tty: false,
  Cmd: ["/bin/sh", "-c", "tail -f /dev/null"], // keep alive
  HostConfig: {
    NetworkMode: "bridge",        // see §6 for network options
    AutoRemove: false,
    Memory: 2 * 1024 * 1024 * 1024, // 2GB cap
  },
});
await container.start();

// run one command (always wrap blocking network cmds with OS timeout)
const exec = await container.exec({
  Cmd: ["/bin/bash", "-c", `timeout 60 ${command}`],
  AttachStdout: true,
  AttachStderr: true,
});
// ... stream + capture output, then compileExecution grounds evidence ...

// teardown on run end
await container.stop().catch(() => {});
await container.remove().catch(() => {});
```

---

### 6. Network Configuration (target reachability)

Choose based on where your authorized target lives:

| Target location | Docker network setting |
| :--- | :--- |
| Public / internet-reachable | default `bridge` |
| Host machine (e.g. app on `localhost:8000`) | `--add-host=host.docker.internal:host-gateway`, target `host.docker.internal` |
| HTB / VPN lab | run an OpenVPN client **inside** the container, or use the SSH backend to a VPN-connected attack box |
| Isolated test network | attach a custom `docker network` |

> **Safety:** keep the sandbox on a network that can reach ONLY the authorized target. Do not
> give it broad access to your corporate LAN.

---

### 7. Environment Variables

Add to your backend `.env`:
```bash
PENTEST_BACKEND=docker
PENTEST_SANDBOX_IMAGE=pentest-sandbox
PENTEST_PROVIDER=ollama
PENTEST_MODEL=qwen2.5:14b
PENTEST_MAX_DECISIONS=20
PENTEST_RUNS_ROOT=data/pentest-runs
# optional remote backend:
# SSH_HOST=... SSH_USER=... SSH_KEY_PATH=...
# optional Claude provider:
# ANTHROPIC_API_KEY=...
```

---

### 8. Rebuilding After Tool Changes

Whenever you add/remove tools, edit `Dockerfile.pentest` and rebuild:
```bash
docker build -t pentest-sandbox -f Dockerfile.pentest .
```
Prune old images/containers periodically:
```bash
docker container prune -f
docker image prune -f
```

---

### 9. Troubleshooting

| Symptom | Fix |
| :--- | :--- |
| `virtualisation support wasn't detected` | Enable VT-x/AMD-V in BIOS; enable WSL2 features |
| `Cannot connect to the Docker daemon` | Start Docker Desktop; check `docker info` |
| Container can't reach `localhost` target | Use `host.docker.internal` (see §6) |
| Command hangs forever | Ensure OS `timeout` wraps blocking commands (Executor rule) |
| Image too large / slow build | Use the curated tool list, not `kali-linux-headless` |
| Permission errors on run dirs | Ensure `data/pentest-runs` is writable; dirs `0o700` |

---

### 10. Setup Checklist

- [ ] `docker run hello-world` succeeds
- [ ] `kalilinux/kali-rolling` pulled
- [ ] `Dockerfile.pentest` created
- [ ] `pentest-sandbox` image built
- [ ] `docker run --rm pentest-sandbox nmap --version` works
- [ ] `npm install dockerode` done
- [ ] Network path to authorized target confirmed
- [ ] `.env` pentest variables set
- [ ] Ollama model pulled (`ollama pull qwen2.5:14b`) or Claude key set
