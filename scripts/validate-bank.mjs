#!/usr/bin/env node
// Checks the question bank files (bank/*.json) before they reach the game.
//   node scripts/validate-bank.mjs            → checks every bank file, exit 1 on any error (CI)
//   node scripts/validate-bank.mjs --hook     → Claude Code PostToolUse hook: reads the edited file from stdin,
//                                               checks it only if it's a bank file; exit 2 shows the errors to Claude
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BANK_DIR = join(ROOT, "bank");
const TYPES = new Set(["true_false", "multiple_choice", "fill_blank", "open"]);
const isText = (v) => typeof v === "string" && v.trim().length > 0;

/** All the problems in one bank object (empty list = valid). */
export function validateBank(bank) {
  const errors = [];
  if (bank?.version !== 1) errors.push('"version" must be 1');
  if (!Array.isArray(bank?.quizzes)) return [...errors, '"quizzes" must be a list'];
  const titles = new Set();
  bank.quizzes.forEach((quiz, qi) => {
    const where = `quiz ${qi} (${quiz?.title ?? "no title"})`;
    for (const field of ["subject", "topic", "title"]) if (!isText(quiz?.[field])) errors.push(`${where}: "${field}" is missing`);
    if (!isText(quiz?.source) || !/^https:\/\/\S+$/.test(quiz.source)) errors.push(`${where}: "source" must be the https URL the questions come from`);
    const key = `${quiz?.subject}/${quiz?.topic}/${quiz?.title}`;
    if (titles.has(key)) errors.push(`${where}: another quiz has the same subject, topic and title`);
    titles.add(key);
    if (!Array.isArray(quiz?.questions) || quiz.questions.length === 0) {
      errors.push(`${where}: "questions" must be a non-empty list`);
      return;
    }
    const ids = new Set();
    quiz.questions.forEach((q, i) => {
      const at = `${where}, question ${q?.id ?? i}`;
      if (!isText(q?.id) || !/^q\d+$/.test(q.id)) errors.push(`${at}: "id" must look like q1, q2…`);
      else if (ids.has(q.id)) errors.push(`${at}: duplicate id`);
      else ids.add(q.id);
      if (!TYPES.has(q?.type)) errors.push(`${at}: unknown type "${q?.type}"`);
      if (!isText(q?.question)) errors.push(`${at}: "question" is empty`);
      if (!isText(q?.explanation)) errors.push(`${at}: "explanation" is empty`);
      if (q?.type === "true_false" && typeof q.answer !== "boolean") errors.push(`${at}: true/false answer must be true or false`);
      if (q?.type === "multiple_choice") {
        const ok = Array.isArray(q.options) && q.options.length === 4 && q.options.every(isText) && new Set(q.options).size === 4;
        if (!ok) errors.push(`${at}: multiple choice needs exactly 4 different options`);
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) errors.push(`${at}: multiple choice answer must be the index 0-3`);
      }
      if (q?.type === "fill_blank") {
        if (!isText(q.answer)) errors.push(`${at}: fill-in-the-blank needs the missing word as "answer"`);
        if (!String(q.question).includes("_____")) errors.push(`${at}: fill-in-the-blank question must contain _____`);
        if (q.accept !== undefined && !(Array.isArray(q.accept) && q.accept.every(isText))) errors.push(`${at}: "accept" must be a list of words`);
      }
      if (q?.type === "open" && !isText(q.answer)) errors.push(`${at}: open question needs a model "answer"`);
    });
  });
  return errors;
}

function checkFile(path) {
  try {
    return validateBank(JSON.parse(readFileSync(path, "utf8")));
  } catch (e) {
    return [`not valid JSON: ${e.message}`];
  }
}

// Only the real banks: drafts and review reports live next to them but aren't banks.
const isBankFile = (name) => name.endsWith(".json") && !name.endsWith(".draft.json") && !name.endsWith(".review.json") && !name.includes("test-set");

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--hook")) {
    let event = null;
    try {
      event = JSON.parse(readFileSync(0, "utf8"));
    } catch {
      process.exit(0);
    }
    const file = event?.tool_input?.file_path ? resolve(event.cwd ?? ROOT, event.tool_input.file_path) : "";
    if (!file || dirname(file) !== BANK_DIR || !isBankFile(basename(file))) process.exit(0);
    const errors = checkFile(file);
    if (errors.length) {
      console.error(`The question bank ${relative(ROOT, file)} is invalid; fix it:\n- ${errors.slice(0, 30).join("\n- ")}`);
      process.exit(2);
    }
    process.exit(0);
  }

  // Files named on the command line (e.g. a draft before its review), otherwise every bank file.
  const named = process.argv.slice(2).filter((a) => a.endsWith(".json")).map((a) => resolve(a));
  const files = named.length ? named : existsSync(BANK_DIR) ? readdirSync(BANK_DIR).filter(isBankFile).map((n) => join(BANK_DIR, n)) : [];
  let failed = false;
  for (const path of files) {
    const name = relative(ROOT, path).replace(/\\/g, "/");
    const errors = existsSync(path) ? checkFile(path) : ["file not found"];
    if (errors.length) {
      failed = true;
      console.error(`✗ ${name}\n- ${errors.join("\n- ")}`);
    } else {
      const bank = JSON.parse(readFileSync(path, "utf8"));
      console.log(`✓ ${name}: ${bank.quizzes.length} sources, ${bank.quizzes.reduce((n, q) => n + q.questions.length, 0)} questions`);
    }
  }
  if (files.length === 0) console.log("No bank files.");
  process.exit(failed ? 1 : 0);
}
