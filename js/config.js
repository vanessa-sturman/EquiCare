// EquiCare Environment Configuration
// Leave SUPABASE_URL and SUPABASE_ANON_KEY blank while running locally on http://localhost:8080.
// When deploying your free Cloud Beta (see cloud/DEPLOY_BETA_GUIDE.md), paste your public Supabase URL & Anon Key below.
// NEVER put your Gemini API key or Supabase service_role key in this file — those stay strictly on the server!

export const EQUICARE_CONFIG = {
  APP_VERSION: '1.0.0-beta',
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  // Optional Google Form / email link for beta testers to send feedback
  FEEDBACK_URL: '',
  CONTACT_EMAIL: '',
};

export function isCloudBetaConfigured() {
  return Boolean(EQUICARE_CONFIG.SUPABASE_URL && EQUICARE_CONFIG.SUPABASE_ANON_KEY);
}
