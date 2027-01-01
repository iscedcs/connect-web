import { contactFileResponse } from "@/lib/contact-file/respond";
import { URLS } from "@/lib/const";
import { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return contactFileResponse(URLS.profile.public.replace("{deviceId}", id), `/customer/${id}`);
}
