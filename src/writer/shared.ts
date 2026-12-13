import fs from "node:fs";
import path from "node:path";

const POSTS_DIR = path.resolve("src/content/posts");
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-_]{0,60}$/;

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export function resolvePostDir(slug: string) {
	if (!SLUG_PATTERN.test(slug)) return null;
	const dir = path.join(POSTS_DIR, slug);
	if (!dir.startsWith(POSTS_DIR + path.sep)) return null;
	return dir;
}

export function uniqueFileName(dir: string, name: string) {
	const ext = path.extname(name).toLowerCase();
	const base = path.basename(name, path.extname(name));
	const safeBase = base.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/^-+|-+$/g, "") || "image";
	const safeExt = /^\.[a-z0-9]{1,5}$/.test(ext) ? ext : ".png";
	let candidate = `${safeBase}${safeExt}`;
	let counter = 2;
	while (fs.existsSync(path.join(dir, candidate))) {
		candidate = `${safeBase}-${counter}${safeExt}`;
		counter++;
	}
	return candidate;
}

export function jsonResponse(status: number, payload: unknown) {
	return new Response(JSON.stringify(payload), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
}

export async function readJson(request: Request) {
	try {
		return (await request.json()) as Record<string, unknown>;
	} catch {
		return null;
	}
}
