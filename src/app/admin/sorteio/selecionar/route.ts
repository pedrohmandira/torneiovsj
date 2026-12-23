import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
export async function POST(request: NextRequest) {
  await requireAdmin();
  const data = await request.formData();
  const count = Number(data.get("count"));
  return NextResponse.redirect(new URL(`/admin/sorteio?count=${Number.isInteger(count) && count >= 3 && count <= 12 ? count : 3}`, request.url), 303);
}
