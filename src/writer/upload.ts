import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { MAX_IMAGE_BYTES, jsonResponse, readJson, resolvePostDir, uniqueFileName } from "./shared";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const body = await readJson(request);
	if (!body) return jsonResponse(400, { error: "请求格式错误" });

	const dir = resolvePostDir(String(body.slug ?? "").trim());
	if (!dir) return jsonResponse(400, { error: "请先填写正确的网址名" });

	const match = /^data:image\/[a-zA-Z0-9+.-]+;base64,(.+)$/.exec(String(body.dataUrl ?? ""));
	if (!match) return jsonResponse(400, { error: "图片格式不正确" });

	const buffer = Buffer.from(match[1], "base64");
	if (buffer.length > MAX_IMAGE_BYTES) {
		return jsonResponse(400, { error: "图片超过 15MB" });
	}

	fs.mkdirSync(dir, { recursive: true });
	const fileName = uniqueFileName(dir, String(body.fileName ?? "image.png"));
	fs.writeFileSync(path.join(dir, fileName), buffer);
	return jsonResponse(200, { ok: true, path: `./${fileName}` });
};
