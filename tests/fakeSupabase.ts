// A tiny in-memory stand-in for the Supabase client, just enough for these routes.
type Row = Record<string, any>;
export type Db = Record<string, Row[]>;

export function makeDb(seed: Db = {}): Db {
  return { issues: [], subscriptions: [], payments: [], ...seed };
}

class Query {
  private filters: [string, any][] = [];
  private op: "select" | "update" | "insert" | "upsert" = "select";
  private payload: any = null;
  private opts: any = {};
  private wantRows = false;
  constructor(private db: Db, private table: string) {}

  select(_cols?: string) {
    if (this.op !== "select") this.wantRows = true;
    return this;
  }
  eq(col: string, val: any) {
    this.filters.push([col, val]);
    return this;
  }
  update(p: Row) {
    this.op = "update";
    this.payload = p;
    return this;
  }
  insert(p: Row) {
    this.op = "insert";
    this.payload = p;
    return this;
  }
  upsert(p: Row, opts: any = {}) {
    this.op = "upsert";
    this.payload = p;
    this.opts = opts;
    return this;
  }
  private matches(r: Row) {
    return this.filters.every(([c, v]) => r[c] === v);
  }
  private run(): { data: any; error: any } {
    const rows = (this.db[this.table] ??= []);
    if (this.op === "select") return { data: rows.filter((r) => this.matches(r)), error: null };
    if (this.op === "update") {
      const hit = rows.filter((r) => this.matches(r));
      hit.forEach((r) => Object.assign(r, this.payload));
      return { data: this.wantRows ? hit : null, error: null };
    }
    const keys: string[] = (this.opts.onConflict ?? "").split(",").filter(Boolean);
    const clash = (this.table === "issues" ? ["user_id", "day"] : keys).length
      ? rows.find((r) =>
          (this.op === "insert" ? ["user_id", "day"] : keys).every((k) => r[k] === this.payload[k])
        )
      : undefined;
    if (this.op === "insert") {
      if (this.table === "issues" && clash) return { data: null, error: { code: "23505" } };
      rows.push({ id: String(rows.length + 1), paid: false, closed: false, turns: 0, ...this.payload });
      return { data: null, error: null };
    }
    if (clash) {
      if (!this.opts.ignoreDuplicates) Object.assign(clash, this.payload);
    } else {
      rows.push({ id: String(rows.length + 1), paid: false, closed: false, turns: 0, ...this.payload });
    }
    return { data: null, error: null };
  }
  maybeSingle() {
    const { data, error } = this.run();
    return Promise.resolve({ data: data?.[0] ?? null, error });
  }
  then(resolve: (v: any) => any, reject?: (e: any) => any) {
    return Promise.resolve(this.run()).then(resolve, reject);
  }
}

export function fakeClient(db: Db, user: { id: string; email: string } | null) {
  return {
    auth: { getUser: async () => ({ data: { user } }) },
    from: (table: string) => new Query(db, table),
  };
}
