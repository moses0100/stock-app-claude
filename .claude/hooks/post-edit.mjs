#!/usr/bin/env node
// PostToolUse hook (Edit/Write): format → lint → test ไฟล์ที่เพิ่งแก้
// exit 2 + stderr = ส่งปัญหากลับให้ Claude แก้ต่อ, exit 0 = ผ่าน
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const filePath = input.tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!filePath) process.exit(0);

const rel = path.relative(root, path.resolve(root, filePath)).split(path.sep).join("/");
if (rel.startsWith("..") || /^(node_modules|\.next|lib\/generated|docs)\//.test(rel)) process.exit(0);

const ext = path.extname(rel);
const run = (cmd) => execSync(cmd, { cwd: root, stdio: "pipe", encoding: "utf8", timeout: 120_000 });
const problems = [];

// 1) format
if ([".ts", ".tsx", ".js", ".mjs", ".json", ".css", ".md", ".yml", ".yaml"].includes(ext)) {
  try {
    run(`pnpm exec prettier --write --ignore-unknown "${rel}"`);
  } catch (e) {
    problems.push(`prettier:\n${e.stdout ?? ""}${e.stderr ?? ""}`);
  }
}

// 2) lint
if ([".ts", ".tsx", ".js", ".mjs"].includes(ext)) {
  try {
    run(`pnpm exec eslint --max-warnings=0 "${rel}"`);
  } catch (e) {
    problems.push(`eslint:\n${e.stdout ?? ""}${e.stderr ?? ""}`);
  }
}

// 3) test — เฉพาะไฟล์ที่กระทบ logic (stock-service, actions, validations, queries, tests)
if (/\.(ts|tsx)$/.test(rel) && /^(lib|app\/actions|tests)\//.test(rel)) {
  try {
    run(`pnpm exec vitest related --run --passWithNoTests "${rel}"`);
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`;
    problems.push(`vitest:\n${out.split("\n").slice(-60).join("\n")}`);
  }
}

if (problems.length > 0) {
  process.stderr.write(`[post-edit hook] ${rel} มีปัญหา:\n\n${problems.join("\n\n")}`);
  process.exit(2);
}
