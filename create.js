#!/usr/bin/env node
import * as p from "@clack/prompts";
import { existsSync, readdirSync } from "node:fs";
import { cp, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const DEFAULT_NAME = "my-app";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { title: { type: "string" }, id: { type: "string" } },
});

const checkName = (v) => {
  const name = v || DEFAULT_NAME;
  if (!/^[a-z][a-z0-9-]*$/.test(name)) return "Use lowercase letters, numbers and dashes";
  if (existsSync(name) && readdirSync(name).length) return `${name} is not empty`;
};

const checkTitle = (v) => {
  if (v && /["\\<>]/.test(v)) return "Can't contain \" \\ < or >";
};

const checkId = (v) => {
  if (v && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v)) return "Should look like com.example.myapp";
};

const bail = (message) => {
  p.cancel(message);
  process.exit(1);
};

p.intro("Create a Tauri + SolidJS 2.0 app");

const argError =
  (positionals[0] !== undefined && checkName(positionals[0])) ||
  (flags.title !== undefined && checkTitle(flags.title)) ||
  (flags.id !== undefined && checkId(flags.id));
if (argError) bail(argError);

const answers = await p.group(
  {
    name: async () =>
      positionals[0] ??
      p.text({
        message: "Package name",
        placeholder: DEFAULT_NAME,
        defaultValue: DEFAULT_NAME,
        validate: checkName,
      }),
    title: async ({ results }) => {
      const fallback = String(results.name)
        .split("-")
        .filter(Boolean)
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join(" ");
      return (
        flags.title ??
        p.text({
          message: "Window title",
          placeholder: fallback,
          defaultValue: fallback,
          validate: checkTitle,
        })
      );
    },
    id: async ({ results }) => {
      const fallback = `com.example.${String(results.name).replaceAll("-", "")}`;
      return (
        flags.id ??
        p.text({
          message: "Identifier",
          placeholder: fallback,
          defaultValue: fallback,
          validate: checkId,
        })
      );
    },
  },
  { onCancel: () => bail("Cancelled") },
);

const name = String(answers.name || DEFAULT_NAME);
const dir = resolve(name);

const values = {
  __NAME__: name,
  __NAME_SNAKE__: name.replaceAll("-", "_"),
  __TITLE__: String(answers.title),
  __IDENTIFIER__: String(answers.id),
};
const pattern = new RegExp(Object.keys(values).join("|"), "g");

await cp(join(import.meta.dirname, "template"), dir, {
  recursive: true,
  filter: (src) => !["node_modules", "target", "dist", "gen"].includes(basename(src)),
});

for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const text = await readFile(path, "utf8");
  const filled = text.replace(pattern, (match) => values[match]);
  if (filled !== text) await writeFile(path, filled);
}

const ignore = join(dir, "_gitignore");
if (existsSync(ignore)) await rename(ignore, join(dir, ".gitignore"));

p.outro(`Done! cd ${name} && pnpm install && pnpm tauri dev`);
