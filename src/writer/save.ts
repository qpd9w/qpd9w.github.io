import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { jsonResponse, readJson, resolvePostDir } from "./shared";

export const prerender = false;

const MANAGED_KEYS = new Set([
	"title",
	"published",
	"description",
	"image",
	"tags",
	"category",
]);

// Frontmatter lines the form does not manage are kept as they are.
function extraFrontmatterLines(raw: string) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
	if (!match) return [];
	const lines = match[1].split(/\r?\n/);
	const extras: string[] = [];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (/^[ \t]/.test(line)) {
			extras.push(line);
			continue;
		}
		const key = /^([A-Za-z0-9_-]+):/.exec(line)?.[1];
		if (key && MANAGED_KEYS.has(key)) {
			while (i + 1 < lines.length && /^[ \t]/.test(lines[i + 1])) i++;
			continue;
		}
		extras.push(line);
	}
	return extras.filter((line) => line.trim() !== "");
}

export const POST: APIRoute = async ({ request }) => {
	const body = await readJson(request);
	if (!body) return jsonResponse(400, { error: "请求格式错误" });

	const slug = String(body.slug ?? "").trim();
	const dir = resolvePostDir(slug);
	if (!dir) {
		return jsonResponse(400, { error: "网址名只能用小写字母、数字、连字符和下划线" });
	}

	const title = String(body.title ?? "").trim();
	if (!title) return jsonResponse(400, { error: "标题不能为空" });

	const file = path.join(dir, "index.md");
	const exists = fs.existsSync(file);
	if (exists && body.update !== true) {
		return jsonResponse(409, { error: `已存在同名文章：${slug}` });
	}

	const rawDate = String(body.published ?? "");
	const published = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
		? rawDate
		: new Date().toISOString().slice(0, 10);
	const tags = Array.isArray(body.tags)
		? body.tags.map((tag) => String(tag).trim()).filter(Boolean)
		: [];

	const frontmatter = [
		"---",
		`title: ${JSON.stringify(title)}`,
		`published: ${published}`,
		`description: ${JSON.stringify(String(body.description ?? ""))}`,
		`image: ${JSON.stringify(String(body.image ?? ""))}`,
		`tags: ${JSON.stringify(tags)}`,
		`category: ${JSON.stringify(String(body.category ?? ""))}`,
		...(exists
			? extraFrontmatterLines(fs.readFileSync(file, "utf8"))
			: ["draft: false", "lang: ''"]),
		"---",
		"",
		String(body.content ?? ""),
		"",
	].join("\n");

	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(file, frontmatter, "utf8");

	const refresh = (
		globalThis as { __writerRefreshContent?: () => Promise<void> }
	).__writerRefreshContent;
	try {
		await refresh?.();
	} catch (error) {
		console.error("[writer] 内容同步失败，重启开发服务器后可见：", error);
	}

	return jsonResponse(200, { ok: true, slug, url: `/posts/${slug}/` });
};
