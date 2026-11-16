import assert from "node:assert/strict";
import { test } from "node:test";

import type { Doc, SessionMeta } from "../indexer.ts";
import { groupHits } from "../results.ts";
import { buildIndex, search } from "../search.ts";

function doc(sessionPath: string): Doc {
	return { id: `${sessionPath}:0`, sessionPath, role: "user", text: "deploy pipeline" };
}

const meta = {
	version: 1,
	sessions: {
		"/s/here.jsonl": { cwd: "/work/app-feature", size: 1, mtimeMs: 1, rounds: 1 },
		"/s/main.jsonl": { cwd: "/work/app", size: 1, mtimeMs: 1, rounds: 1 },
	},
} as unknown as SessionMeta;

const hits = search(buildIndex([doc("/s/here.jsonl"), doc("/s/main.jsonl")]), "pipeline");

test("excludeCwd drops the sessions born in that directory", () => {
	const results = groupHits(hits, meta, { includeExtraRoots: true, extraRoots: [], excludeCwd: "/work/app-feature" });
	assert.deepEqual(results.map((r) => r.path), ["/s/main.jsonl"]);
});

test("without excludeCwd every matching session stays", () => {
	const results = groupHits(hits, meta, { includeExtraRoots: true, extraRoots: [] });
	assert.deepEqual(results.map((r) => r.path).sort(), ["/s/here.jsonl", "/s/main.jsonl"]);
});
