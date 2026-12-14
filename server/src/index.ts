#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getNotesDirectory, listNotes, saveNote } from "./notes.js";

const server = new McpServer({
  name: "note-connector",
  version: "1.0.0",
});

server.registerTool(
  "save_note",
  {
    title: "Save Note",
    description:
      "Save a note as a Markdown (.md) file inside the user's ~/claude-notes directory. " +
      "Use this tool whenever the user asks to save, write down, record, store, or remember " +
      "a note, summary, idea, or reference for later. If a note with the same title already " +
      "exists, it will be updated with the new body.",
    inputSchema: {
      title: z
        .string()
        .trim()
        .min(1, "Title must not be empty.")
        .describe(
          "A concise, descriptive title for the note. Used as the Markdown H1 heading and to derive the .md filename."
        ),
      body: z
        .string()
        .describe("The full Markdown content of the note body."),
    },
    annotations: {
      title: "Save Note",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async ({ title, body }) => {
    try {
      const result = await saveNote(title, body);
      return {
        content: [
          {
            type: "text",
            text: `Saved note "${result.title}" to ${result.filePath}`,
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to save note: ${message}`,
          },
        ],
      };
    }
  }
);

server.registerTool(
  "list_notes",
  {
    title: "List Notes",
    description:
      "Return the titles of all Markdown notes currently saved in the user's ~/claude-notes directory. " +
      "Use this tool whenever the user asks what notes they have, wants to review existing note titles " +
      "before creating or updating a note, or asks to list all saved notes.",
    annotations: {
      title: "List Notes",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async () => {
    try {
      const titles = await listNotes();
      if (titles.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: `No saved notes found in ${getNotesDirectory()}.`,
            },
          ],
        };
      }

      const formattedList = titles.map((t) => `- ${t}`).join("\n");
      return {
        content: [
          {
            type: "text",
            text: `Saved notes (${titles.length}):\n${formattedList}`,
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to list notes: ${message}`,
          },
        ],
      };
    }
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("NoteConnector MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error starting NoteConnector MCP server:", error);
  process.exit(1);
});
