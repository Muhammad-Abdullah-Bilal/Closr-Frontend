import { NextResponse } from "next/server";

export async function GET() {
  try {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://client-nego-parc-agent.fastapicloud.dev";

    const response = await fetch(`${backendUrl}/health`, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
      // Avoid caching the health check response
      cache: "no-store",
    });

    if (!response.ok) {
      const errorData = await response.text();
      return NextResponse.json(
        { status: "unhealthy", error: `Backend returned status ${response.status}: ${errorData}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error in health check proxy:", error);
    return NextResponse.json(
      { status: "unhealthy", error: error.message || "Could not connect to backend server" },
      { status: 503 }
    );
  }
}
