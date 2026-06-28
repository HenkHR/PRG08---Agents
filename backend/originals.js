import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export const originalsDir = "./public/originals";

export async function getMarkdownFiles(dir = originalsDir) {
    const dirEntries = await readdir(dir, { withFileTypes: true });
    return dirEntries
        .filter((entry) => entry.isFile())
        .filter((entry) => entry.name.endsWith(".md"))
        .map((entry) => path.join(dir, entry.name));
}

export async function getOriginalDocumentTitles(dir = originalsDir) {
    const files = await getMarkdownFiles(dir);
    const titles = await Promise.all(
        files.map(async (filePath) => {
            const content = await readFile(filePath, "utf-8");
            const match = content.match(/^#\s+(.+)$/m);
            return (
                match?.[1] ??
                path.basename(filePath, path.extname(filePath)).replace(/-/g, " ")
            );
        })
    );
    return titles.sort((a, b) => a.localeCompare(b, "nl"));
}
