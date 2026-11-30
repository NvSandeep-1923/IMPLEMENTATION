export type VercelNodeRequest = {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};
export type VercelNodeResponse = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
};

/** Adapt Web-standard handlers to Vercel's Node.js Functions request contract. */
export function adaptWebHandler(
  handler: (request: Request) => Promise<Response> | Response,
) {
  return async (req: VercelNodeRequest, res: VercelNodeResponse) => {
    try {
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers || {})) {
        if (typeof value === "string") headers.set(name, value);
        else if (Array.isArray(value)) headers.set(name, value.join(", "));
      }
      const method = (req.method || "GET").toUpperCase();
      let body: string | undefined;
      if (method !== "GET" && method !== "HEAD" && req.body !== undefined) {
        body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
        if (!headers.has("content-type")) headers.set("content-type", "application/json");
      }
      const request = new Request(
        new URL(req.url || "/", "https://trafficconnect.invalid"),
        { method, headers, ...(body === undefined ? {} : { body }) },
      );
      const response = await handler(request);
      res.statusCode = response.status;
      response.headers.forEach((value, name) => res.setHeader(name, value));
      res.end(await response.text());
    } catch (error) {
      res.statusCode = 500;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify({
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown server error",
      }));
    }
  };
}
