
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabaseUrl =
    "https://pgcxpnrkuzhwewqkehee.supabase.co";

const supabaseKey =
    "sb_publishable_VQ6_EWm9TidOfQTolVFf8Q_HSCpnuOs";

export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);
