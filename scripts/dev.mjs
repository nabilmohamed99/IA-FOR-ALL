import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const archives = fileURLToPath(new URL("../.private/", import.meta.url));
const options = process.argv.slice(2);
const args = options.filter((argument)=>argument!=="--public");
const fullCourse = !options.includes("--public") && existsSync(new URL("../.private/manifest.json", import.meta.url));
const child = spawn(process.execPath, [next, "dev", "--webpack", "--hostname", "127.0.0.1", ...args], {
  cwd,
  env:{...process.env,ACADEMY_PRIVATE:fullCourse?"1":"0",ACADEMY_PRIVATE_ROOT:fullCourse?archives:""},
  stdio:"inherit",
  windowsHide:true,
});
child.on("error",(error)=>{console.error(error.message);process.exitCode=1;});
child.on("exit",(code)=>{process.exitCode=code??1;});
