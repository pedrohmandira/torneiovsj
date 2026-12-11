import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { validToken } from "./auth-token";
export const COOKIE_NAME = "vsj_admin";
export async function isAdmin() { return validToken((await cookies()).get(COOKIE_NAME)?.value, process.env.ADMIN_PASSWORD); }
export async function requireAdmin() { if (!(await isAdmin())) redirect("/admin/entrar"); }
