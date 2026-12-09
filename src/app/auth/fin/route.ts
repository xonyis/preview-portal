import { NextResponse } from "next/server";

import { portalUrl } from "@/lib/portal-url";
import { deleteSession } from "@/lib/session";

export async function GET(request: Request) {
  await deleteSession();
  return NextResponse.redirect(portalUrl(request, "/login"));
}
