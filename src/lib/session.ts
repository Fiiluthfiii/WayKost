import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./jwt";

// Dipakai di server component / route handler.
export async function getSession() {
  const token = cookies().get(COOKIE)?.value;
  return token ? verifyToken(token) : null;
}
