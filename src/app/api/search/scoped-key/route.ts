import { NextResponse } from "next/server";
import { getSession } from "@/server/auth/session";
import { generateScopedSearchKey, isAlgoliaConfigured } from "@/server/services/search/algolia";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { error: "UNAUTHENTICATED" },
      {
        status: 401,
        headers: {
          "Cache-Control": "private, no-store"
        }
      }
    );
  }

  if (!isAlgoliaConfigured()) {
    return NextResponse.json(
      {
        error: "Search provider not configured"
      },
      {
        status: 501,
        headers: {
          "Cache-Control": "private, no-store"
        }
      }
    );
  }

  const payload = generateScopedSearchKey(session.userId);

  return NextResponse.json(
    {
      ...payload,
      appId: process.env.ALGOLIA_APP_ID,
      indexName: process.env.ALGOLIA_INDEX_NAME
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store"
      }
    }
  );
}
