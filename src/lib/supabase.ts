import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Create a robust Proxy handler to allow arbitrary chaining and return empty arrays
// during static builds or when environment variables are not populated.
const createDummyClient = () => {
  const dummyHandler: ProxyHandler<any> = {
    get(target: any, prop: string): any {
      if (prop === "then") {
        return (resolve: any) => resolve({ data: [], error: null, count: 0 });
      }
      // Return a function that when executed returns another proxy for infinite chaining
      return () => new Proxy({}, dummyHandler);
    }
  };
  return new Proxy({}, dummyHandler);
};

// Export the client. If URL or Key is missing, fall back to the dummy proxy client.
export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : (createDummyClient() as ReturnType<typeof createClient>);
