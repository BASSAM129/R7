export async function sendDiscordLog(message: string) {
  const webhookUrls = [
    process.env.DISCORD_WEBHOOK_URL,
    process.env.DISCORD_WEBHOOK_URL_1,
    process.env.DISCORD_WEBHOOK_URL_2,
  ].filter(Boolean) as string[];

  if (webhookUrls.length === 0) return;

  await Promise.all(
    webhookUrls.map((url) =>
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message.slice(0, 1900) }),
      }),
    ),
  );
}
