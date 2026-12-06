import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { makeAuth } from "./auth";
import { testDb } from "./testdb";
import { users } from "./db/schema";
import { DEMO_ACCOUNTS } from "./demo";

describe("auth schema mapping", () => {
  it("signs up into our users table; clients cannot set role", async () => {
    const db = await testDb();
    const auth = makeAuth(db);
    // `role` is not an accepted input; an attacker-supplied value must not stick.
    const body = { name: "A", email: "a@x.com", password: "correct-horse-battery", role: "admin" } as never;
    const { user } = await auth.api.signUpEmail({ body });
    const [row] = await db.select().from(users).where(eq(users.id, user.id));
    expect(row.email).toBe("a@x.com");
    expect(row.role).toBe("seller");
    expect(row.twoFactorEnabled).toBeFalsy();
  });
});

describe("demo sign-in", () => {
  afterEach(() => { delete process.env.NEXT_PUBLIC_DEMO_LOGIN; });
  const setup = async () => {
    const db = await testDb();
    const auth = makeAuth(db);
    await auth.api.signUpEmail({ body: { name: "Demo", email: DEMO_ACCOUNTS.seller.email, password: "never-used-by-anyone-1" } });
    await db.update(users).set({ twoFactorEnabled: true }).where(eq(users.email, DEMO_ACCOUNTS.seller.email));
    return auth;
  };

  it("is refused while the demo switch is off", async () => {
    const auth = await setup();
    await expect(auth.api.demoLogin({ body: { role: "seller" } })).rejects.toThrow();
  });

  it("opens a session on the demo account, skipping the two-step prompt, while it is on", async () => {
    const auth = await setup();
    process.env.NEXT_PUBLIC_DEMO_LOGIN = "on";
    const { headers } = await auth.api.demoLogin({ body: { role: "seller" }, returnHeaders: true });
    const cookie = (headers.get("set-cookie") ?? "").split(",").map((c) => c.split(";")[0]).join("; ");
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    expect(session?.user.email).toBe(DEMO_ACCOUNTS.seller.email);
  });
});
