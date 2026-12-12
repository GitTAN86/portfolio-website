// Serves the static export the way the live host does, including the
// Content-Security-Policy from public/.htaccess, so tests catch blocked requests.
import http from "node:http";
import { readFileSync } from "node:fs";
import handler from "serve-handler";

const htaccess = readFileSync(new URL("../out/.htaccess", import.meta.url), "utf8");
const csp = htaccess
  .match(/Content-Security-Policy "([^"]+)"/)[1]
  .replace("; upgrade-insecure-requests", "");

const port = Number(process.env.PORT || 3200);

http
  .createServer((request, response) => {
    response.setHeader("Content-Security-Policy", csp);
    return handler(request, response, { public: "out", trailingSlash: true });
  })
  .listen(port, () => console.log(`Serving out/ on http://localhost:${port}`));
