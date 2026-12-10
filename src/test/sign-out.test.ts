import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSession, getSession, setSession } from "@/lib/api-session";
import { getSautiApiUrl, refreshAccessToken, signOut, signOutEverywhere } from "@/lib/sauti-api";

const session = {
  accessToken: "access-1",
  refreshToken: "refresh-1",
  user: { id: "user-1", email: "mama@example.test" },
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("signOut", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    setSession(session);
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  it("clears the local session and revokes its refresh token on the API", () => {
    signOut();

    expect(getSession()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${getSautiApiUrl()}/auth/logout`);
    expect(init.method).toBe("POST");
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(init.body as string)).toEqual({ refreshToken: "refresh-1" });
  });

  it("still signs out locally when the API cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));

    expect(() => signOut()).not.toThrow();
    await Promise.resolve();
    expect(getSession()).toBeNull();
  });

  it("does not call the API when nobody is signed in", () => {
    clearSession();
    signOut();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not restore a session when a refresh finishes after sign-out", async () => {
    let finishRefresh!: (res: Response) => void;
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("/auth/refresh")
        ? new Promise<Response>((resolve) => (finishRefresh = resolve))
        : Promise.resolve(new Response(null, { status: 204 })),
    );

    const pending = refreshAccessToken();
    signOut();
    finishRefresh(jsonResponse({ ...session, accessToken: "access-2", refreshToken: "refresh-2" }));

    await expect(pending).resolves.toBeNull();
    expect(getSession()).toBeNull();
    const revoked = fetchMock.mock.calls
      .filter(([url]) => (url as string).endsWith("/auth/logout"))
      .map(([, init]) => JSON.parse((init as RequestInit).body as string).refreshToken);
    expect(revoked).toEqual(["refresh-1", "refresh-2"]);
  });
});

describe("signOutEverywhere", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setSession(session);
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  it("asks the API to revoke every session, then clears this one", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await signOutEverywhere();

    expect(getSession()).toBeNull();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${getSautiApiUrl()}/auth/logout-all`);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer access-1");
  });

  it("keeps the user signed in and reports the failure when the API does not confirm", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Server error" }, 500));

    await expect(signOutEverywhere()).rejects.toThrow();
    expect(getSession()?.refreshToken).toBe("refresh-1");
  });
});
