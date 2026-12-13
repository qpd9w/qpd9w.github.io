import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { jsonResponse, resolvePostDir } from "./shared";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
	const slug = (url.searchParams.get("slug") ?? "").trim();
	const dir = resolvePostDir(slug);
	if (!dir) return jsonResponse(400, { error: "网址名不正确" });

	const post = (await getCollection("posts")).find((entry) => entry.slug === slug);
	if (!post) return jsonResponse(404, { error: `找不到文章：${slug}` });

	const imageUrls: Record<string, string> = {};
	for (const name of fs.readdirSync(dir)) {
		if (!/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name)) continue;
		const fileUrl = `/@fs/${path.join(dir, name).replace(/\\/g, "/")}`;
		imageUrls[`./${name}`] = fileUrl;
		imageUrls[name] = fileUrl;
	}

	const published = post.data.published;
	return jsonResponse(200, {
		slug,
		title: post.data.title ?? "",
		published:
			published instanceof Date
				? published.toISOString().slice(0, 10)
				: String(published ?? ""),
		category: post.data.category ?? "",
		tags: post.data.tags ?? [],
		description: post.data.description ?? "",
		image: post.data.image ?? "",
		content: post.body ?? "",
		imageUrls,
	});
};
