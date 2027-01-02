/** Public values only (the same ones every website visitor receives). No secrets here. */
export const SITE = "https://readmyreport.com";
export const API: string = import.meta.env.VITE_API ?? SITE;
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? "https://ayoqespnnkoqkxdahihv.supabase.co";
export const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5b3Flc3BubmtvcWt4ZGFoaWh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0NTQ5NTQsImV4cCI6MjA5OTAzMDk1NH0.y1Pu5fvPW15_lie_HBnUL1eGrbnFKmfe30doKCfWNx8";
export const SUPPORT_EMAIL = "hello@readmyreport.com";
export const MAX_PAGES = 10;
