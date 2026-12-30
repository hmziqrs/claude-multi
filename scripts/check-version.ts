import { readFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { semver } from "bun";

const STABLE_VERSION_RE = /^\d+\.\d+\.\d+$/;
const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

interface PackageJson {
  name: string;
  version: string;
}

async function getNpmVersion(packageName: string): Promise<string> {
  const response = await fetch(`https://registry.npmjs.org/${packageName}/latest`, {
    signal: AbortSignal.timeout(10000),
  });

  if (response.status === 404) {
    console.log("📦 Package not found on npm registry. This will be the first publish.");
    return "0.0.0";
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = (await response.json()) as { version?: unknown };
  if (typeof data.version !== "string" || !VERSION_RE.test(data.version)) {
    throw new Error(`Invalid version returned by npm registry: ${String(data.version)}`);
  }
  return data.version;
}

function getPackageInfo(): PackageJson {
  const packageJsonPath = join(process.cwd(), "package.json");
  const content = readFileSync(packageJsonPath, "utf-8");
  return JSON.parse(content) as PackageJson;
}

async function main() {
  console.log("🔍 Checking version...\n");

  const pkg = getPackageInfo();
  if (!VERSION_RE.test(pkg.version)) {
    throw new Error(`Invalid package.json version: ${pkg.version}`);
  }
  console.log(`📦 Package: ${pkg.name}`);
  console.log(`📄 package.json version: ${pkg.version}`);

  const npmVersion = await getNpmVersion(pkg.name);
  console.log(`📡 npm registry version: ${npmVersion}`);

  const comparison = semver.order(pkg.version, npmVersion);

  console.log("\n" + "=".repeat(50));

  const stable = STABLE_VERSION_RE.test(pkg.version);
  const shouldPublish = comparison > 0 && stable;

  if (!stable) {
    console.log("⏭️  SKIP PUBLISH");
    console.log(`   ${pkg.version} is a prerelease, and publishing would make it the latest version on npm`);
  } else if (comparison > 0) {
    console.log("✅ SHOULD PUBLISH");
    console.log(`   ${pkg.version} > ${npmVersion}`);
  } else if (comparison === 0) {
    console.log("⏭️  SKIP PUBLISH");
    console.log(`   Versions are equal: ${pkg.version}`);
  } else {
    console.log("❌ SKIP PUBLISH");
    console.log(`   package.json version is OLDER than npm`);
    console.log(`   ${pkg.version} < ${npmVersion}`);
  }
  console.log("=".repeat(50));

  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `should_publish=${shouldPublish}\n` + `package_version=${pkg.version}\n` + `npm_version=${npmVersion}\n`,
    );
  }

  process.exit(0);
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});
