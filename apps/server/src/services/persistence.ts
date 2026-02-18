import fs from "node:fs";
import path from "node:path";
import { env } from "../env.js";

/**
 * LevelDB-style persistence using the filesystem.
 * Stores Yjs document state as binary files.
 * In production, swap this for a proper database (Postgres, S3, etc).
 */
export class DocumentPersistence {
  private dataDir: string;

  constructor() {
    this.dataDir = path.resolve(env.DATA_DIR);
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private getDocPath(docName: string): string {
    // Sanitize the doc name to prevent path traversal
    const safe = docName.replace(/[^a-zA-Z0-9_-]/g, "_");
    return path.join(this.dataDir, `${safe}.yjs`);
  }

  async load(docName: string): Promise<Uint8Array | null> {
    const filePath = this.getDocPath(docName);
    try {
      if (fs.existsSync(filePath)) {
        const data = fs.readFileSync(filePath);
        return new Uint8Array(data);
      }
    } catch (err) {
      console.error(`[Persistence] Failed to load doc "${docName}":`, err);
    }
    return null;
  }

  async save(docName: string, state: Uint8Array): Promise<void> {
    const filePath = this.getDocPath(docName);
    try {
      fs.writeFileSync(filePath, Buffer.from(state));
    } catch (err) {
      console.error(`[Persistence] Failed to save doc "${docName}":`, err);
    }
  }

  async delete(docName: string): Promise<void> {
    const filePath = this.getDocPath(docName);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      console.error(`[Persistence] Failed to delete doc "${docName}":`, err);
    }
  }

  listDocuments(): string[] {
    try {
      return fs
        .readdirSync(this.dataDir)
        .filter((f) => f.endsWith(".yjs"))
        .map((f) => f.replace(".yjs", ""));
    } catch {
      return [];
    }
  }
}
