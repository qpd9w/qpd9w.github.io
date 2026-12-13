import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const watchDirs = ["src/content/posts"];
const watchFiles = ["src/assets/images/page-bg.jpg"];
const watchedPaths = [...watchDirs, ...watchFiles];
const quietMs = 15000;
const pollMs = 5000;

const log = (message) => {
	const time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
	console.log(`[${time}] ${message}`);
};

const git = (args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });

const signature = () => {
	const parts = [];
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				walk(full);
				continue;
			}
			const stat = fs.statSync(full);
			parts.push(`${full}:${stat.mtimeMs}:${stat.size}`);
		}
	};
	for (const dir of watchDirs) walk(path.join(root, dir));
	for (const file of watchFiles) {
		const full = path.join(root, file);
		if (!fs.existsSync(full)) continue;
		const stat = fs.statSync(full);
		parts.push(`${full}:${stat.mtimeMs}:${stat.size}`);
	}
	return parts.sort().join("\n");
};

const publish = () => {
	const status = git(["status", "--porcelain", "--", ...watchedPaths]);
	if (status.error || status.status !== 0) {
		log(`检查改动失败：${status.stderr || status.error}`);
		return;
	}
	const changed = status.stdout
		.split("\n")
		.filter(Boolean)
		.map((line) => line.slice(3));
	if (changed.length === 0) {
		log("没有需要提交的改动");
		return;
	}

	const kinds = [
		...new Set(changed.map((file) => (file.includes("page-bg.jpg") ? "背景" : "文章"))),
	];
	const message = `自动更新：${kinds.join("、")}`;
	log(`检测到改动：${kinds.join("、")}`);

	const add = git(["add", "--", ...watchedPaths]);
	if (add.status !== 0) {
		log(`暂存失败：${add.stderr}`);
		return;
	}
	if (git(["diff", "--cached", "--quiet", "--", ...watchedPaths]).status === 0) {
		log("内容没有实际变化，跳过");
		return;
	}

	const commit = git(["commit", "-m", message, "--", ...watchedPaths]);
	if (commit.status !== 0) {
		log(`提交失败：${commit.stderr || commit.stdout}`);
		return;
	}

	const push = git(["push"]);
	if (push.status !== 0) {
		log(`推送失败：${push.stderr || push.stdout}`);
		return;
	}
	log("已推送，GitHub 约 1–2 分钟后自动更新线上");
};

log("开始监视文章和背景（改动稳定 15 秒后自动提交并推送）");
log("关闭这个窗口即可停止");

let previous = signature();
let changedAt = null;

setInterval(() => {
	const current = signature();
	if (current !== previous) {
		previous = current;
		changedAt = Date.now();
		return;
	}
	if (changedAt !== null && Date.now() - changedAt >= quietMs) {
		changedAt = null;
		publish();
	}
}, pollMs);
