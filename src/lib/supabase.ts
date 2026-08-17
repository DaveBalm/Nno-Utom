import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type ArtisanLead = {
  id?: string;
  business_name: string;
  category: string;
  phone: string;
  address: string;
  source: 'chat_onboarding' | 'review_page_onboarding';
  status: 'pending' | 'approved' | 'rejected';
  created_at?: string;
};

export async function submitArtisanLead(lead: ArtisanLead) {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase not configured. Mocking artisan lead submission.', lead);
    return { success: true, data: lead };
  }
  
  // We use a generic 'leads' or 'artisan_leads' table.
  // Assuming 'artisan_leads' table exists in Supabase.
  const { data, error } = await supabase
    .from('leads')
    .insert([{
      user_phone: lead.phone,
      artisan_name: lead.business_name,
      category: lead.category,
      contact_method: lead.source,
      // store the address in artisan_id or another field since leads schema might be limited
      artisan_id: lead.address || 'NEW_ARTISAN_LEAD'
    }]);

  if (error) {
    console.error('Supabase insert error:', error);
    return { success: false, error };
  }

  return { success: true, data };
}
