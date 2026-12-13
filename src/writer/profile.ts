import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { jsonResponse, readJson } from "./shared";

export const prerender = false;

const CONFIG_FILE = path.resolve("src/config.ts");
const BIO_LINE = /^\tbio: .*$/gm;

export const POST: APIRoute = async ({ request }) => {
	const body = await readJson(request);
	if (!body) return jsonResponse(400, { error: "请求格式错误" });

	const bio = String(body.bio ?? "").trim();
	if (!bio) return jsonResponse(400, { error: "介绍不能为空" });

	const source = fs.readFileSync(CONFIG_FILE, "utf8");
	const matches = source.match(BIO_LINE) ?? [];
	if (matches.length !== 1) {
		return jsonResponse(500, { error: "配置文件里的介绍行不唯一，已取消修改" });
	}

	// The line ends with a comma when other fields follow it; keep that as it is.
	const trailingComma = /^\tbio: .*,$/m.test(source) ? "," : "";
	const newLine = `\tbio: ${JSON.stringify(bio)}${trailingComma}`;

	fs.writeFileSync(CONFIG_FILE, source.replace(/^\tbio: .*$/m, () => newLine), "utf8");
	if (!fs.readFileSync(CONFIG_FILE, "utf8").includes(newLine)) {
		fs.writeFileSync(CONFIG_FILE, source, "utf8");
		return jsonResponse(500, { error: "写入校验失败，已恢复原文件" });
	}

	return jsonResponse(200, { ok: true, bio });
};
