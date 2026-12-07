// 작성일시: 2026-12-07 11:14 (KST)
// 브라우저용 Supabase 클라이언트. publishable 키만 쓴다.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
