// Cycle 185: multiplayer (presence) configuration.
//
// Fill in the two values below from your Supabase project and the
// multiplayer presence layer turns on automatically — no other code
// change is needed. While either value is empty the whole feature
// stays completely off and the game plays exactly as single-player.
//
// Where to find them (Supabase dashboard):
//   1. Create a project at https://supabase.com (free tier is fine).
//   2. Project Settings -> API Keys (or "Data API" in newer UI):
//      - "Project URL"  -> supabaseUrl    (https://<ref>.supabase.co)
//      - "anon public"  -> supabaseAnonKey (publishable key; it is
//        designed to ship in browser code. Never paste the
//        service_role / secret key here.)
//   3. Realtime is on by default; presence + broadcast need no
//      tables, no SQL and no auth setup for this stage.
//
// The anon key only grants what Row Level Security allows. This
// stage uses Realtime presence/broadcast only and touches no tables,
// so no policies are required.
window.KotobaMultiplayerConfig = {
  supabaseUrl: 'https://ndxwjaruaxnnumlampwt.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5keHdqYXJ1YXhubnVtbGFtcHd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NjYyNzksImV4cCI6MjExMzQ0MjI3OX0.2vuO8wztWySt-xuvZzeyqem14B3jClRXmax8pekpad4',
  // Realtime channel name. Everyone on the same channel sees each
  // other; bump the suffix to start a fresh room.
  channel: 'shibuya-presence-v1'
};
