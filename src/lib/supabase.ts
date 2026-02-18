import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

//export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type SurveyResponse = {
  id?: string;
  created_at?: string;
  lang: string;
  role: string;
  sectors: string[];
  ticket: string;
  pain: string;
  web3: string;
  call: string;
  email: string;
  ip_country?: string;
};
