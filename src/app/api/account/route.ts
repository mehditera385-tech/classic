import { authenticate } from "@/lib/server/auth-api";

export function POST(request: Request) {
  return authenticate(request, false);
}
