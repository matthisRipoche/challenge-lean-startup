import { connection } from "next/server";

import { checkDatabase } from "@/lib/health";

// Utilisée par le déploiement pour vérifier que l'appli et la base répondent.
export async function GET() {
  await connection();
  const health = await checkDatabase();

  if (!health.ok) {
    return Response.json({ status: "error", database: "down" }, { status: 503 });
  }
  return Response.json({ status: "ok", database: "up" });
}
