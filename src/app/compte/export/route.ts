import { connection } from "next/server";

import { exportAccount } from "@/lib/account-data";
import { getSessionUser } from "@/lib/session";

// Droit d'accès : un fichier avec toutes mes données. Sans passer par requireAccess : un mineur en attente
// d'accord parental a aussi ce droit.
export async function GET() {
  await connection();
  const user = await getSessionUser();
  if (!user) return new Response(null, { status: 401 });
  return new Response(JSON.stringify(await exportAccount(user), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="lucidd-mes-donnees.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
