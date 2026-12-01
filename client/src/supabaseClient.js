import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yrockmgmuupphhajknm.supabase.co/';
const supabaseAnonKey = 'sb_publishable_UNaLBNciFDyzP4a68Z5mCw_X2bCAXHl';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);