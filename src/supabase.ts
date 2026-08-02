import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bruoxdrulyrnamoxtuxw.supabase.co';
const supabaseAnonKey = 'sb_publishable_AwvrMPtniD795AA7UX5ieQ_GFKewks2';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
