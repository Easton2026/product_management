#!/usr/bin/env node
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { runCli } = require("../core/cli/index.js");

const exitCode = await runCli(process.argv.slice(2));
process.exitCode = exitCode;
