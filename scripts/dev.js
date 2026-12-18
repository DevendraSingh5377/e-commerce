const { spawn } = require("child_process");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

const processes = [];

function startService(name, cwd, args) {
  const child = spawn(npmCmd, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  child.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  processes.push(child);
  return child;
}

console.log("Starting Badminton Store backend and frontend for local development...");
startService("backend", path.join(rootDir, "backend"), ["run", "dev"]);
startService("frontend", path.join(rootDir, "frontend"), ["run", "dev"]);

function shutdown() {
  for (const child of processes) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
