import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const supabaseUrl = 'https://dcatpadrsjizeygsdetq.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjYXRwYWRyc2ppemV5Z3NkZXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4ODY1NjYsImV4cCI6MjA4OTQ2MjU2Nn0.0EdxlXB26FxrB70QeETUGRsNGc1jI1iO_QUrMhzcL5E'
 
export const supabase = createClient(supabaseUrl, supabaseKey)

