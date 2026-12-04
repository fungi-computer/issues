import assert from "node:assert/strict";
import { inspectIssueTree } from "@fungi.computer/issues";
const report = inspectIssueTree({});
assert.deepEqual(report.records, []);
assert.deepEqual(report.diagnostics, []);

import { Schema } from "effect";
import { issueIndexSnapshotSchema } from "@fungi.computer/issues";
assert.equal(
  Schema.decodeUnknownSync(issueIndexSnapshotSchema)({
    repository: "tracker",
    commit: "a".repeat(40),
    report,
    indexedAt: 1,
  }).report.status,
  "pass",
);
