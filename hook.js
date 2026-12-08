#!/usr/bin/env node
// Claude Code UserPromptSubmit kancası (0.2 ile geriye uyumlu giriş noktası). Asıl iş cli.js'de.
"use strict";
const { main } = require("./cli");
const { esle, puanla } = require("./tetik");

if (require.main === module) {
  let ham = "";
  process.stdin.on("data", (p) => (ham += p));
  process.stdin.on("end", () => { process.exitCode = main(["--ortam", "claude"], ham); });
}

module.exports = { esle, puanla };
