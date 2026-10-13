import { COLLECTORS } from '../../data/collectors';

export async function GET() {
  return new Response(JSON.stringify(COLLECTORS, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*"
    }
  });
}
