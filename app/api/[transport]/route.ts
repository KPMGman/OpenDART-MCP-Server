import { createMcpHandler } from "mcp-handler";

import { registerAllTools } from "@/lib/tools";

import { runWithRequestApiKey } from "@/lib/opendart/client";

const mcpHandler = createMcpHandler(
  (server) => {
    registerAllTools(server);
  },
  {
    capabilities: {},
  },
  {
    basePath: "/api",
    maxDuration: 60,
    verboseLogs: true,
  }
);

async function handler(req: Request) {
  // Copilot Studio -> MCP 서버 인증
  const mcpApiKey = req.headers.get("x-api-key");
  const expectedMcpApiKey = process.env.MCP_API_KEY;

  if (!expectedMcpApiKey) {
    console.error("MCP_API_KEY is not configured");

    return new Response("Server authentication is not configured", {
      status: 500,
    });
  }

  if (mcpApiKey !== expectedMcpApiKey) {
    console.warn("Unauthorized MCP request");

    return new Response("Unauthorized", {
      status: 401,
    });
  }

  // MCP 서버 -> OpenDART API 인증
  const openDartApiKey = process.env.OPENDART_API_KEY;

  if (!openDartApiKey) {
    console.error("OPENDART_API_KEY is not configured");

    return new Response("OpenDART API key is not configured", {
      status: 500,
    });
  }

  // 인증 완료 후 MCP 요청 처리
  return runWithRequestApiKey(
    openDartApiKey,
    () => mcpHandler(req)
  );
}

// HEAD 요청은 MCP handler로 넘기지 않고 즉시 응답
function head() {
  return new Response(null, {
    status: 405,
    headers: {
      Allow: "POST, DELETE",
    },
  });
}

export {
  handler as GET,
  handler as POST,
  handler as DELETE,
  head as HEAD,
};
