import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { sendDiscordLog } from "@/lib/discord";

describe("sendDiscordLog", () => {
  const env = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...env };
  });

  afterEach(() => {
    process.env = env;
  });

  it("does nothing when webhooks are not configured", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;
    delete process.env.DISCORD_WEBHOOK_URL_1;
    delete process.env.DISCORD_WEBHOOK_URL_2;

    await expect(sendDiscordLog("x")).resolves.toBeUndefined();
  });

  it("posts to configured webhooks", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://example.com/hook0";
    process.env.DISCORD_WEBHOOK_URL_1 = "https://example.com/hook1";
    process.env.DISCORD_WEBHOOK_URL_2 = "https://example.com/hook2";

    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    // @ts-expect-error mock
    global.fetch = fetchMock;

    await sendDiscordLog("hello");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/hook0",
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/hook1",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
