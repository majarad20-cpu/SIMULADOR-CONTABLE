/* Análisis estático de index.html + simulador/*.js: detecta identificadores indefinidos. */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf-8");
const baseScript = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];

const simFiles = ["datos_demo.js", "casos.js", "escenarios.js", "motor.js"];
const combinado = [
  baseScript,
  ...simFiles.map((f) => `\n/* === simulador/${f} === */\n` + fs.readFileSync(path.join(root, "simulador", f), "utf-8")),
].join("\n");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sim-lint-"));
fs.writeFileSync(path.join(dir, "simulador_completo.js"), combinado);
fs.writeFileSync(
  path.join(dir, "eslint.config.mjs"),
  `export default [{
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "script",
      globals: Object.fromEntries([
        "window","document","localStorage","indexedDB","console","setTimeout","clearTimeout",
        "FileReader","Image","URL","Blob","TextDecoder","Uint8Array","atob","btoa","Response",
        "CompressionStream","DecompressionStream","Intl"
      ].map((g) => [g, "readonly"]))
    },
    rules: { "no-undef": "error" }
  }];`
);

const eslint = path.join(__dirname, "node_modules", "eslint", "bin", "eslint.js");
const r = spawnSync(process.execPath, [eslint, "-c", "eslint.config.mjs", "simulador_completo.js"], { cwd: dir, stdio: "inherit" });
if (r.status === 0) console.log("Lint OK: sin identificadores indefinidos en index.html ni simulador/*.js.");
process.exit(r.status ?? 1);
