# NoteConnector

A local-only **stdio** [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server and [Claude Desktop Extension (`.mcpb`)](https://github.com/anthropics/mcpb) that lets Claude save and list Markdown notes directly on your computer.

---

## 1. What NoteConnector Is & Who It Serves

**NoteConnector** gives AI assistants like Claude two local filesystem tools over standard input/output (`stdio`):

- **`save_note`** — Takes a `title` and `body` and saves the note as a clean Markdown (`.md`) file inside `~/claude-notes` (created automatically if it does not exist).
- **`list_notes`** — Returns the titles of all Markdown notes currently saved in `~/claude-notes`.

There is **no HTTP server, no database, no API keys, and nothing hosted online**. Every note stays on your machine as a plain `.md` file.

### Who It Serves

- **Claude Desktop & MCP users** who want Claude to remember ideas, meeting notes, summaries, or snippets locally without third-party cloud storage.
- **Markdown & PKM users** (Obsidian, VS Code, Logseq, plain text) who want AI-generated notes stored in an open, human-readable folder (`~/claude-notes`).
- **Developers learning MCP** who want a minimal, production-structured TypeScript `stdio` MCP server packaged as a `.mcpb` extension.

---

## 2. Tech Stack & Rationale

| Technology | Why It Was Chosen |
| --- | --- |
| **Node.js (`>= 18`)** | Cross-platform runtime supported natively by Claude Desktop extensions and standard for local TypeScript MCP servers. |
| **TypeScript (`^5.7`)** | Catches schema, path-handling, and SDK integration bugs at compile time before the server runs. |
| **`@modelcontextprotocol/sdk`** | Official Anthropic TypeScript SDK providing `McpServer` and `StdioServerTransport` for spec-compliant JSON-RPC communication. |
| **Zod (`^3.23`)** | Defines runtime input validation and generates the JSON Schemas Claude uses to understand tool arguments. |
| **MCP `stdio` Transport** | Runs as a local subprocess over stdin/stdout with zero open network ports, auth setup, or online hosting. |
| **Local Markdown (`~/claude-notes`)** | Stores notes in a universal, future-proof format without requiring a database or background service. |
| **`@anthropic-ai/mcpb`** | Bundles the compiled server, `manifest.json`, icon, and runtime `node_modules` into a single `.mcpb` file for one-click Claude Desktop installation. |

---

## 3. Getting Started

You can install NoteConnector in two ways: download the pre-built `.mcpb` extension from **GitHub Releases** (fastest), or build from a fresh **Git clone**.

### Option 1: Install Pre-Built Extension from GitHub Releases (Fastest)

If you just want to use NoteConnector in Claude Desktop without cloning the repository or running build commands:

1. Ensure **Node.js `>= 18`** and **Claude Desktop** are installed on your machine.
2. Go to the [Releases page](https://github.com/ChijiokeUhegwu/NoteConnector/releases) and download **`NoteConnector.mcpb`** from the latest release assets.
3. Open **Claude Desktop** → **Settings → Extensions**.
4. Drag and drop `NoteConnector.mcpb` into the Extensions window (or select the file to install) and enable it.

---

### Option 2: Build & Run from Source (Fresh Clone)

#### Prerequisites

- **Git**
- **Node.js `>= 18`** and **npm** (verify with `node -v` and `npm -v`)
- **Claude Desktop** (to use the tools inside Claude)

#### Step-by-Step Setup

Run these commands in order from your terminal:

```bash
# 1. Clone the repository and enter the project directory
git clone https://github.com/ChijiokeUhegwu/NoteConnector.git
cd NoteConnector

# 2. Enter the server directory and install dependencies
cd server
npm install

# 3. Compile TypeScript to server/build/
npm run build
```

At this point, the compiled MCP server entry point is ready at `server/build/index.js`.

#### Verify the Server Locally (Optional)

Test both tools over `stdio` using the official MCP Inspector CLI before connecting Claude Desktop:

```bash
# From inside the server/ directory:
npx --yes @modelcontextprotocol/inspector --cli node build/index.js --method tools/list

# Save a test note into ~/claude-notes
npx --yes @modelcontextprotocol/inspector --cli node build/index.js --method tools/call --tool-name save_note --tool-arg "title=Hello NoteConnector" --tool-arg "body=First local Markdown note."

# List saved note titles
npx --yes @modelcontextprotocol/inspector --cli node build/index.js --method tools/call --tool-name list_notes
```

#### Connect Your Local Build to Claude Desktop

Choose **either** Option A (package your own `.mcpb` extension) or Option B (manual JSON config).

##### Option A: Package & Install as a `.mcpb` Extension

From the repository root (`NoteConnector/`):

```bash
# 1. Return to the repository root (if you are inside server/)
cd ..

# 2. Install the MCPB CLI globally
npm install -g @anthropic-ai/mcpb

# 3. Validate the extension manifest
mcpb validate manifest.json

# 4. Build the self-contained .mcpb bundle
mcpb pack .
```

This creates `NoteConnector.mcpb` in the repository root. Install it in Claude Desktop:

1. Open **Claude Desktop**.
2. Go to **Settings → Extensions**.
3. Drag and drop `NoteConnector.mcpb` into the Extensions window (or select it to install) and enable it.

##### Option B: Manual `claude_desktop_config.json` Setup

1. Open your Claude Desktop configuration file:
   - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
2. Add `note-connector` under `mcpServers`, replacing the path with the absolute path to your cloned repo:

```json
{
  "mcpServers": {
    "note-connector": {
      "command": "node",
      "args": [
        "/absolute/path/to/NoteConnector/server/build/index.js"
      ]
    }
  }
}
```

> **Windows example:** `"C:\\path\\to\\NoteConnector\\server\\build\\index.js"`

3. Restart **Claude Desktop** completely so it loads the server.

---

## Project Structure

```text
NoteConnector/
├── manifest.json       # Claude Desktop Extension (MCPB v0.3) manifest
├── icon.png            # 512x512 extension icon
├── .mcpbignore         # Excludes TypeScript sources and devDependencies from .mcpb
├── README.md
└── server/
    ├── package.json    # Server dependencies and build/start scripts
    ├── tsconfig.json   # TypeScript compiler configuration
    ├── src/
    │   ├── index.ts    # MCP stdio server and tool registrations (save_note, list_notes)
    │   └── notes.ts    # Markdown formatting, filename sanitization, and ~/claude-notes I/O
    └── build/          # Compiled JavaScript output (generated by npm run build)
```

## License

MIT
