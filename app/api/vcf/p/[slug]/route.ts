import { contactFileResponse } from "@/lib/contact-file/respond";
import { URLS } from "@/lib/const";
import { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return contactFileResponse(URLS.profile.public_by_slug.replace("{slug}", slug), `/p/${slug}`);
}
