/**
 * Tests for the session-path helpers in index.ts.
 * Run with: node --test test/index-helpers.test.ts
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { cwdDirName, findCompanions, headerCwd } from "../index.ts";

test("cwdDirName maps a cwd to pi's per-cwd directory name", () => {
	assert.equal(cwdDirName("/Users/me/Devs/my repo"), "--Users-me-Devs-my repo--");
	assert.equal(cwdDirName("/a/b:c"), "--a-b-c--");
	assert.equal(cwdDirName("relative/path"), "--relative-path--");
});

test("headerCwd reads the cwd from the session header line", () => {
	const dir = mkdtempSync(join(tmpdir(), "sesssearch-"));
	const file = join(dir, "session.jsonl");
	writeFileSync(file, JSON.stringify({ type: "session", id: "abc", cwd: "/Users/me/project" }) + "\n");
	assert.equal(headerCwd(file), "/Users/me/project");
	rmSync(dir, { recursive: true, force: true });
});

test("headerCwd returns undefined for a file without a header", () => {
	const dir = mkdtempSync(join(tmpdir(), "sesssearch-"));
	const file = join(dir, "empty.jsonl");
	writeFileSync(file, "not json\n");
	assert.equal(headerCwd(file), undefined);
	assert.equal(headerCwd(join(dir, "missing.jsonl")), undefined);
	rmSync(dir, { recursive: true, force: true });
});

test("findCompanions lists the session dir, its screenshots, and only its own subagent runs", () => {
	const dir = mkdtempSync(join(tmpdir(), "sesssearch-"));
	const id = "project_review";
	const file = `2026-10-01T10-00-00-000Z_${id}.jsonl`;
	for (const rel of [
		`${file.replace(".jsonl", "")}/run-0/session.jsonl`,
		`.pi-agent-browser-artifacts/${id}/shot.png`,
		"subagent-artifacts/run1_reviewer_output.md",
		"subagent-artifacts/run2_reviewer_output.md",
	]) {
		mkdirSync(join(dir, rel, ".."), { recursive: true });
		writeFileSync(join(dir, rel), "x");
	}
	writeFileSync(join(dir, "subagent-artifacts", "run1_reviewer_meta.json"), JSON.stringify({ parentSessionId: id }));
	writeFileSync(join(dir, "subagent-artifacts", "run2_reviewer_meta.json"), JSON.stringify({ parentSessionId: "review" }));
	assert.deepEqual(findCompanions(dir, file, id).sort(), [
		`.pi-agent-browser-artifacts/${id}`,
		file.replace(".jsonl", ""),
		"subagent-artifacts/run1_reviewer_meta.json",
		"subagent-artifacts/run1_reviewer_output.md",
	]);
	rmSync(dir, { recursive: true, force: true });
});
