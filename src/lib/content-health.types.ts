export type ContentIssueKind = "missing" | "broken" | "temporary" | "unsupported";

export type ContentIssue = {
  table: string;
  id: string;
  field: string;
  label: string;
  kind: ContentIssueKind;
  url: string | null;
  replacement: string;
};

export type ContentHealthReport = {
  ok: boolean;
  checked: number;
  issues: ContentIssue[];
  summary: Record<string, number>;
};