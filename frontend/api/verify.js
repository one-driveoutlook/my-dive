
import { checkBotId } from "botid/server";

export async function POST(request) {
  try {
    const { isBot } = await checkBotId();

    if (isBot) {
      return Response.json(
        {
          verified: false,
          message: "Automated traffic blocked",
        },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return Response.json(
      {
        verified: true,
        message: "Request passed BotID verification",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("BotID error:", error);

    return Response.json(
      {
        verified: false,
        message: "Verification unavailable",
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
