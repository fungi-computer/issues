import * as Schema from "effect/Schema";

/** Canonical issue states, shared by validation and serialized projections. */
export const issueStatusSchema = Schema.Literals([
  "needs-triage",
  "needs-info",
  "ready-for-agent",
  "ready-for-human",
  "in-progress",
  "resolved",
  "wontfix",
]);
/** Canonical triage state of an issue. */
export type IssueStatus = typeof issueStatusSchema.Type;

/** A path, content or dependency violation in the complete input tree. */
export const issueDiagnosticSchema = Schema.Struct({
  /** Input file key identifying the ticket that needs correction. */
  path: Schema.String,
  /** Machine-readable rule violated by the ticket or dependency graph. */
  code: Schema.Literals([
    "invalid-ticket-path",
    "invalid-frontmatter",
    "id-path-mismatch",
    "duplicate-id",
    "title-mismatch",
    "missing-section",
    "unknown-blocker",
    "self-blocker",
    "blocker-cycle",
  ]),
  /** Human-readable explanation of the failed rule. */
  detail: Schema.String,
});
/** A typed violation found in the complete issue tree. */
export type IssueDiagnostic = typeof issueDiagnosticSchema.Type;

/** Ticket identity and dependency state used by the ready frontier. */
export const issueSummarySchema = Schema.Struct({
  /** Stable ticket identifier from its parsed frontmatter. */
  id: Schema.String,
  /** Issue file path relative to the issues directory. */
  path: Schema.String,
  /** Canonical triage state of the ticket. */
  status: issueStatusSchema,
  /** Whether a declared blocker is absent or not resolved/wontfix. */
  blocked: Schema.Boolean,
});
/** Ticket identity and state used to evaluate dependency readiness. */
export type IssueSummary = typeof issueSummarySchema.Type;

/** Validated metadata, without raw issue text or Git objects. */
export const issueIndexRecordSchema = Schema.Struct({
  /** Stable ticket identifier from its frontmatter. */
  id: Schema.String,
  /** Human-readable issue title. */
  title: Schema.String,
  /** Canonical triage state of the ticket. */
  status: issueStatusSchema,
  /** Priority used to order the issue frontier. */
  priority: Schema.Literals(["p0", "p1", "p2", "p3"]),
  /** Declared assignee, or null when unassigned. */
  assignee: Schema.NullOr(Schema.String),
  /** Declared product areas associated with the issue. */
  areas: Schema.Array(Schema.String),
  /** Stable identifiers of prerequisite tickets. */
  blocked_by: Schema.Array(Schema.String),
  /** Final slice wires all of this effort's user surfaces. */
  reachable: Schema.optionalKey(Schema.Boolean),
  /** Issue file path relative to the issues directory. */
  path: Schema.String,
  /** Whether a declared blocker is absent or not resolved/wontfix. */
  blocked: Schema.Boolean,
});
/** Validated issue metadata retained in the Team index. */
export type IssueIndexRecord = typeof issueIndexRecordSchema.Type;

/** The validator's serialized result for one complete tree. */
export const issueTrackerReportSchema = Schema.Struct({
  /** Version of the serialized report representation. */
  schemaVersion: Schema.Literal(1),
  /** Pass only when the complete tree has no diagnostics. */
  status: Schema.Literals(["pass", "fail"]),
  /** Parsed graph summaries, retained even when validation fails. */
  issues: Schema.Array(issueSummarySchema),
  /** Validated index records; empty when any diagnostic exists. */
  records: Schema.Array(issueIndexRecordSchema),
  /** Unassigned ready ticket IDs whose declared blockers are settled. */
  frontier: Schema.Array(Schema.String),
  /** Rule violations sorted by input path and diagnostic code. */
  diagnostics: Schema.Array(issueDiagnosticSchema),
});
/** Complete-tree validation result with metadata and diagnostics. */
export type IssueTrackerReport = typeof issueTrackerReportSchema.Type;

/** A successful issue-tree projection at an immutable commit. */
export const issueIndexSnapshotSchema = Schema.Struct({
  /** Team tracker repository identity. */
  repository: Schema.String.check(Schema.isMinLength(1)),
  /** Immutable Git commit represented by this projection. */
  commit: Schema.String.check(Schema.isPattern(/^[0-9a-f]{40}$/u)),
  /** Successful complete-tree validation report. */
  report: issueTrackerReportSchema,
  /** Projection completion time in milliseconds since the Unix epoch. */
  indexedAt: Schema.Number.check(
    Schema.isInt(),
    Schema.isGreaterThanOrEqualTo(0),
  ),
});
/** Successful metadata projection at one immutable Git commit. */
export type IssueIndexSnapshot = typeof issueIndexSnapshotSchema.Type;

/** Latest accepted work and its diagnostics are distinct from the last successful snapshot. */
export const issueIndexStateSchema = Schema.Struct({
  /** Last successfully validated metadata projection, if available. */
  snapshot: Schema.NullOr(issueIndexSnapshotSchema),
  /** Latest accepted job and diagnostics, separate from the last successful projection. */
  validation: Schema.NullOr(
    Schema.Struct({
      /** Team tracker repository identity. */
      repository: issueIndexSnapshotSchema.fields.repository,
      /** Immutable Git commit accepted for validation. */
      commit: issueIndexSnapshotSchema.fields.commit,
      /** Durable state of the latest accepted validation job. */
      state: Schema.Literals([
        "queued",
        "running",
        "failed",
        "succeeded",
        "superseded",
      ]),
      /** Number of validation attempts claimed for this job. */
      attempts: Schema.Number.check(
        Schema.isInt(),
        Schema.isGreaterThanOrEqualTo(0),
      ),
      /** Closed transport or lease failure, when the job could not finish. */
      failure: Schema.NullOr(
        Schema.Literals(["publisher-unavailable", "lease-expired"]),
      ),
      /** Content violations from validation of this exact commit. */
      diagnostics: Schema.Array(issueDiagnosticSchema),
    }),
  ),
});
/** Current accepted validation state and the last successful index. */
export type IssueIndexState = typeof issueIndexStateSchema.Type;
