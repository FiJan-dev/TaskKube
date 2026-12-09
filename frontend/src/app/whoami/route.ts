// Rota usada só para demonstrar o balanceamento do Ingress:
// cada Pod responde com o próprio nome (hostname do container).
import os from "node:os";

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(`frontend pod: ${os.hostname()}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
