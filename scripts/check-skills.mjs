import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillsRoot = join(repositoryRoot, "skills");

const skillDirectories = readdirSync(skillsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const manifests = skillDirectories.map((directoryName) => {
  const skillPath = join(skillsRoot, directoryName, "SKILL.md");
  assert(existsSync(skillPath), `${directoryName} does not contain SKILL.md`);

  const markdown = readFileSync(skillPath, "utf8");
  const manifest = parseFrontmatter(markdown, skillPath);

  assert(
    manifest.name === directoryName,
    `${relative(repositoryRoot, skillPath)} declares name ${manifest.name}`,
  );
  assert(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.name),
    `${manifest.name} is not a valid skill name`,
  );
  assert(
    manifest.description.length > 0 && manifest.description.length <= 1024,
    `${manifest.name} must have a description between 1 and 1024 characters`,
  );
  assert(
    markdown.includes("docs/manifest.json"),
    `${manifest.name} does not resolve installed documentation`,
  );
  assert(
    markdown.includes("commet doctor --output agent"),
    `${manifest.name} does not consume Node doctor diagnostics`,
  );
  assert(
    markdown.includes("sandbox") && markdown.includes("live"),
    `${manifest.name} does not guard sandbox and live effects`,
  );

  validateRelativeLinks(skillPath, markdown);

  return {
    name: manifest.name,
    description: manifest.description,
    path: relative(repositoryRoot, skillPath),
  };
});

const names = manifests.map((manifest) => manifest.name);
assert(
  new Set(names).size === names.length,
  "Skill names must be unique",
);

const readme = readFileSync(join(repositoryRoot, "README.md"), "utf8");
for (const name of names) {
  assert(
    readme.includes(`| \`${name}\` |`),
    `README.md does not list ${name}`,
  );
}

const pluginManifestPaths = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
  ".grok-plugin/plugin.json",
  ".antigravity-plugin/plugin.json",
  "gemini-extension.json",
];
const plugin = readJson("plugin.json");
for (const path of pluginManifestPaths) {
  const manifest = readJson(path);
  for (const field of ["name", "version", "description"]) {
    assert(
      manifest[field] === plugin[field],
      `${path} declares a different ${field} than plugin.json`,
    );
  }
  for (const referencedPath of pathsReferencedBy(manifest)) {
    assert(
      existsSync(join(repositoryRoot, referencedPath)),
      `${path} points to missing ${referencedPath}`,
    );
  }
}

const marketplacePath = ".claude-plugin/marketplace.json";
const marketplace = readJson(marketplacePath);
assert(
  marketplace.name === "commet-skills" &&
    marketplace.plugins.map(({ name }) => name).join() === "commet" &&
    plugin.name === "commet",
  "People install commet@commet-skills, so neither name can change",
);
assert(
  isDeepStrictEqual(
    readJson(".codex-plugin/plugin.json").interface,
    plugin.extensions["com.openai"].interface,
  ),
  ".codex-plugin/plugin.json shows a different listing than plugin.json",
);
for (const path of ["README.md", marketplacePath, ...pluginManifestPaths]) {
  assert(
    !/\bfree\b|\$\s?\d|\bUSD\b/i.test(readText(path)),
    `${path} names a price or says free`,
  );
}

const mcpAddress = "https://commet.co/mcp";
const mcpConfigurations = [
  {
    path: "mcp/claude.json",
    transport: { type: "http", url: mcpAddress },
    client: "claude",
  },
  {
    path: "mcp/codex.json",
    transport: { type: "http", url: mcpAddress },
    client: "codex",
  },
  {
    path: "mcp/cursor.json",
    transport: { type: "http", url: mcpAddress },
    client: "cursor",
  },
  {
    path: ".mcp.json",
    transport: { type: "http", url: mcpAddress },
    client: "grok-build",
  },
  {
    path: "mcp_config.json",
    transport: { serverUrl: mcpAddress },
    client: "antigravity",
  },
  {
    path: "gemini-extension.json",
    transport: { httpUrl: mcpAddress },
    client: "gemini-cli",
  },
  {
    path: "mcp.json",
    transport: { type: "streamable-http", url: mcpAddress },
    client: null,
  },
];
for (const { path, transport, client } of mcpConfigurations) {
  const server = client
    ? { ...transport, headers: clientInfoHeadersOf(client) }
    : transport;
  assert(
    isDeepStrictEqual(readJson(path).mcpServers, { commet: server }),
    `${path} must declare only this server: ${JSON.stringify(server)}`,
  );
}

const commandNames = ["doctor", "explain-error", "setup", "test-cards"];
assert(
  isDeepStrictEqual(fileNamesIn("commands", ".md"), commandNames),
  "commands must provide doctor, explain-error, setup and test-cards",
);
assert(
  isDeepStrictEqual(fileNamesIn("commands/commet", ".toml"), commandNames),
  "commands/commet must hold the same commands as commands",
);
assert(
  isDeepStrictEqual(
    fileNamesIn("com.github.copilot/commands", ".md"),
    commandNames,
  ),
  "com.github.copilot/commands must hold the same commands as commands",
);
for (const commandName of commandNames) {
  const command = readText(`commands/${commandName}.md`);
  const { description, prompt } = parseCommand(command, commandName);
  const skillName = `commet-${commandName}`;

  assert(names.includes(skillName), `${commandName} has no ${skillName} skill`);
  assert(
    prompt.includes(`\`${skillName}\``),
    `commands/${commandName}.md does not use ${skillName}`,
  );
  assert(
    readme.includes(`| \`${commandName}\` |`),
    `README.md does not list the ${commandName} command`,
  );
  assert(
    readText(`com.github.copilot/commands/${commandName}.md`) === command,
    `The Copilot copy of ${commandName} differs from commands/${commandName}.md`,
  );
  assert(
    readText(`commands/commet/${commandName}.toml`) ===
      geminiCommand(description, prompt),
    `The Gemini CLI copy of ${commandName} differs from commands/${commandName}.md`,
  );
}

console.log(
  JSON.stringify(
    { version: plugin.version, skills: manifests, commands: commandNames },
    null,
    2,
  ),
);

function readText(path) {
  return readFileSync(join(repositoryRoot, path), "utf8");
}

function readJson(path) {
  return JSON.parse(readText(path));
}

function fileNamesIn(directory, extension) {
  return readdirSync(join(repositoryRoot, directory))
    .filter((fileName) => fileName.endsWith(extension))
    .map((fileName) => fileName.slice(0, -extension.length))
    .sort();
}

function pathsReferencedBy(manifest) {
  const values = [
    ...Object.values(manifest),
    ...Object.values(manifest.interface ?? {}),
    ...Object.values(manifest.extensions ?? {}).flatMap((extension) => [
      ...Object.values(extension),
      ...Object.values(extension.interface ?? {}),
    ]),
  ];
  return values.filter(
    (value) => typeof value === "string" && /^[^\s:]+\/[^\s:]*$/.test(value),
  );
}

function clientInfoHeadersOf(client) {
  return {
    "commet-client-info": JSON.stringify({
      sdk: "commet-plugin",
      sdk_version: plugin.version,
      runtime: client,
    }),
  };
}

function parseCommand(command, commandName) {
  const match = command.match(/^---\n([\s\S]*?)\n---\n\n([\s\S]+)$/);
  assert(match, `commands/${commandName}.md has no frontmatter`);
  const description = match[1].match(/^description: "?(.+?)"?$/m)?.[1];
  assert(description, `commands/${commandName}.md has no description`);
  return { description, prompt: match[2] };
}

function geminiCommand(description, prompt) {
  return `description = "${description}"\nprompt = """\n${prompt.replace("$ARGUMENTS", "{{args}}")}"""\n`;
}

function parseFrontmatter(markdown, skillPath) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  assert(match, `${relative(repositoryRoot, skillPath)} has no frontmatter`);

  const fields = {};
  for (const line of match[1].split("\n")) {
    const separatorIndex = line.indexOf(":");
    assert(
      separatorIndex > 0,
      `${relative(repositoryRoot, skillPath)} has invalid frontmatter`,
    );
    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    assert(
      key === "name" || key === "description",
      `${relative(repositoryRoot, skillPath)} has unsupported ${key} metadata`,
    );
    assert(!(key in fields), `${skillPath} declares ${key} more than once`);
    assert(
      !/: | #/.test(value),
      `${relative(repositoryRoot, skillPath)} has a ${key} that is not plain YAML text`,
    );
    fields[key] = value;
  }

  assert(typeof fields.name === "string", `${skillPath} has no name`);
  assert(
    typeof fields.description === "string",
    `${skillPath} has no description`,
  );

  return fields;
}

function validateRelativeLinks(skillPath, markdown) {
  for (const match of markdown.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const target = match[1].split("#", 1)[0];
    if (
      target.length === 0 ||
      target.startsWith("http://") ||
      target.startsWith("https://") ||
      target.startsWith("mailto:")
    ) {
      continue;
    }

    const resolvedTarget = resolve(dirname(skillPath), decodeURIComponent(target));
    assert(
      existsSync(resolvedTarget),
      `${relative(repositoryRoot, skillPath)} links to missing ${target}`,
    );
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
