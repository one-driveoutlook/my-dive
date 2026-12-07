
import { checkBotId } from "botid/server";

export async function POST(request) {
  try {
    const { isBot } = await checkBotId();

    if (isBot) {
      return Response.json(
        { verified: false, error: "Automated traffic blocked" },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return Response.json(
      { verified: true },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("BotID verification failed:", error);

    return Response.json(
      { verified: false, error: "Verification failed" },
      { status: 500 }
    );
  }
}
