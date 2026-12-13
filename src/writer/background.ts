import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";
import { jsonResponse, MAX_IMAGE_BYTES, readJson } from "./shared";

export const prerender = false;

const BG_FILE = path.resolve("src/assets/images/page-bg.jpg");
const DEFAULT_FILE = path.resolve("src/assets/images/page-bg-default.jpg");

// The page imports `page-bg.jpg` by name, so every upload is re-encoded to JPEG
// and written to that same path.
export const POST: APIRoute = async ({ request }) => {
	const body = await readJson(request);
	if (!body) return jsonResponse(400, { error: "请求格式错误" });

	if (body.restore === true) {
		if (!fs.existsSync(DEFAULT_FILE)) {
			return jsonResponse(404, { error: "没有保存默认背景" });
		}
		fs.copyFileSync(DEFAULT_FILE, BG_FILE);
		return jsonResponse(200, { ok: true, restored: true });
	}

	const match = /^data:image\/[a-zA-Z0-9.+-]+;base64,([\s\S]+)$/.exec(
		String(body.dataUrl ?? ""),
	);
	if (!match) return jsonResponse(400, { error: "图片格式不正确" });

	const buffer = Buffer.from(match[1], "base64");
	if (buffer.length > MAX_IMAGE_BYTES) {
		return jsonResponse(400, { error: "图片不能超过 15MB" });
	}

	try {
		await sharp(buffer).jpeg({ quality: 88 }).toFile(BG_FILE);
	} catch {
		return jsonResponse(400, { error: "无法读取这张图片" });
	}

	return jsonResponse(200, { ok: true });
};
