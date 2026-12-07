
import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    {
      path: "/api/*",
      method: "GET",
    },
    {
      path: "/api/*",
      method: "HEAD",
    },
    {
      path: "/api/*",
      method: "POST",
    },
    {
      path: "/api/*",
      method: "PUT",
    },
    {
      path: "/api/*",
      method: "PATCH",
    },
    {
      path: "/api/*",
      method: "DELETE",
    },
  ],
});
