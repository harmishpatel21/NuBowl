import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("../../netlify/lib/supabase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../netlify/lib/supabase")>()),
  getSupabase: vi.fn(() => ({ rpc })),
}));

const { getSupabase } = await import("../../netlify/lib/supabase");
const { default: handler } = await import("../../netlify/functions/subscribe.mts");

const post = (body: unknown) =>
  new Request("http://localhost/api/subscribe", { method: "POST", body: JSON.stringify(body) });

describe("POST /api/subscribe", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ error: null });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("subscribes a normalised email", async () => {
    const res = await handler(post({ email: "  Jamie@Example.COM " }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("subscribe", { p_email: "jamie@example.com" });
  });

  it("rejects invalid emails without calling the database", async () => {
    expect((await handler(post({ email: "nope" }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects emails longer than 200 characters", async () => {
    expect((await handler(post({ email: `${"a".repeat(195)}@b.com` }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects non-POST requests", async () => {
    expect((await handler(new Request("http://localhost/api/subscribe"))).status).toBe(405);
  });

  it("returns 503 when Supabase is not configured", async () => {
    vi.mocked(getSupabase).mockReturnValueOnce(null);
    expect((await handler(post({ email: "a@b.co" }))).status).toBe(503);
  });

  it("returns 500 when the database call fails", async () => {
    rpc.mockResolvedValue({ error: { message: "boom" } });
    expect((await handler(post({ email: "a@b.co" }))).status).toBe(500);
  });
});
