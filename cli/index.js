#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");

const AGENT_CONFIG = {
  copilot: { dir: ".github/prompts", mode: "copilot" },
  claude: { dir: ".claude/commands", mode: "flat" },
  cursor: { dir: ".cursor/commands", mode: "flat" },
  agents: { dir: ".agents/skills", mode: "nested" },
};

const args = process.argv.slice(2);
const command = args[0];

function printUsage() {
  console.log("Usage: pb-spec init [--agent <copilot|claude|cursor|agents>]");
}

if (!command || command === "-h" || command === "--help") {
  printUsage();
  process.exit(0);
}

if (command !== "init") {
  console.error(`Unknown command: ${command}`);
  printUsage();
  process.exit(1);
}

let agent = "copilot";
const agentIdx = args.indexOf("--agent");
if (agentIdx !== -1 && args[agentIdx + 1]) {
  agent = args[agentIdx + 1].toLowerCase();
} else {
  const inlineArg = args.find((a) => a.startsWith("--agent="));
  if (inlineArg) agent = inlineArg.split("=")[1].toLowerCase();
}

const config = AGENT_CONFIG[agent];
if (!config) {
  console.error(
    `Unsupported agent: "${agent}". Choose from: ${Object.keys(AGENT_CONFIG).join(", ")}`
  );
  process.exit(1);
}

const cwd = process.cwd();
const templatesSrc = path.join(PKG_ROOT, "templates");
const skillsSrc = path.join(PKG_ROOT, "skills");
const templatesDest = path.join(cwd, ".pb", "templates");
const skillsDest = path.join(cwd, config.dir);

fs.mkdirSync(templatesDest, { recursive: true });
fs.mkdirSync(skillsDest, { recursive: true });

fs.cpSync(templatesSrc, templatesDest, { recursive: true });

const skillFiles = fs.readdirSync(skillsSrc).filter((f) => f.endsWith(".md"));

for (const file of skillFiles) {
  const srcFile = path.join(skillsSrc, file);
  if (config.mode === "copilot") {
    const outName = file.replace(/\.md$/, ".prompt.md");
    fs.copyFileSync(srcFile, path.join(skillsDest, outName));
  } else if (config.mode === "nested") {
    const skillName = file.replace(/\.md$/, "");
    const skillDir = path.join(skillsDest, skillName);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.copyFileSync(srcFile, path.join(skillDir, "SKILL.md"));
  } else {
    fs.copyFileSync(srcFile, path.join(skillsDest, file));
  }
}

console.log(`Installed ${skillFiles.length} pb.* skills to ${config.dir}`);
console.log("Installed templates to .pb/templates");
console.log("Next: open your AI agent and run /pb.specify <feature description>");