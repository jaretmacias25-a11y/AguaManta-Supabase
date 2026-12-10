// Cliente compartido por las pruebas de integración (rol anon).
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from '../../web/config.js';

export const nuevoCliente = () =>
  createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function barrioDePrueba(sb) {
  const { data, error } = await sb.from('barrios')
    .select('id').eq('parroquia', 'pruebas').single();
  if (error) throw error;
  return data.id;
}
