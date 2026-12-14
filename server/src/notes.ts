import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

/**
 * Returns the directory path where Markdown notes are stored (`~/claude-notes`).
 */
export function getNotesDirectory(): string {
  return path.join(os.homedir(), "claude-notes");
}

/**
 * Converts a note title into a safe `.md` filename that cannot escape the notes directory.
 */
export function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[.\s-]+|[.\s-]+$/g, "");

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return "untitled-note.md";
  }

  const baseName = WINDOWS_RESERVED_NAMES.test(cleaned)
    ? `note-${cleaned}`
    : cleaned;

  return `${baseName}.md`;
}

/**
 * Formats a note title and body into Markdown, avoiding a duplicate H1 if already present.
 */
export function formatMarkdownNote(title: string, body: string): string {
  const trimmedTitle = title.trim();
  const normalizedBody = body.replace(/\r\n/g, "\n").trimEnd();
  const firstLine = normalizedBody.split("\n", 1)[0]?.trim() ?? "";

  if (firstLine === `# ${trimmedTitle}`) {
    return normalizedBody.length > 0 ? `${normalizedBody}\n` : "";
  }

  return normalizedBody.length > 0
    ? `# ${trimmedTitle}\n\n${normalizedBody}\n`
    : `# ${trimmedTitle}\n`;
}

/**
 * Extracts a note's title from its first Markdown H1 heading, falling back to the filename.
 */
export function extractTitleFromMarkdown(
  content: string,
  filename: string
): string {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  for (const line of lines) {
    const match = line.match(/^#\s+(.+)$/);
    if (match && match[1].trim().length > 0) {
      return match[1].trim();
    }
  }
  return filename.replace(/\.md$/i, "");
}

/**
 * Saves a note as a Markdown file inside `~/claude-notes`.
 */
export async function saveNote(
  title: string,
  body: string
): Promise<{ title: string; filePath: string }> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    throw new Error("Note title cannot be empty.");
  }

  const notesDir = getNotesDirectory();
  await fs.mkdir(notesDir, { recursive: true });

  const filename = sanitizeFilename(trimmedTitle);
  const resolvedNotesDir = path.resolve(notesDir);
  const filePath = path.resolve(resolvedNotesDir, filename);

  // Guard against unexpected path traversal outside the notes directory.
  if (
    filePath !== resolvedNotesDir &&
    !filePath.startsWith(`${resolvedNotesDir}${path.sep}`)
  ) {
    throw new Error("Resolved file path escapes the claude-notes directory.");
  }

  const markdown = formatMarkdownNote(trimmedTitle, body);
  await fs.writeFile(filePath, markdown, "utf8");

  return { title: trimmedTitle, filePath };
}

/**
 * Lists the titles of all Markdown notes saved in `~/claude-notes`.
 */
export async function listNotes(): Promise<string[]> {
  const notesDir = getNotesDirectory();

  let entries;
  try {
    entries = await fs.readdir(notesDir, { withFileTypes: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }
    throw error;
  }

  const mdFiles = entries.filter(
    (entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md")
  );

  const titles = await Promise.all(
    mdFiles.map(async (entry) => {
      const filePath = path.join(notesDir, entry.name);
      const content = await fs.readFile(filePath, "utf8");
      return extractTitleFromMarkdown(content, entry.name);
    })
  );

  return titles.sort((a, b) => a.localeCompare(b));
}
