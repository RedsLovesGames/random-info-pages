# Rank Riot: Supabase multiplayer edition

This version needs **no Google Apps Script setup**, no server URL field and no sheet sharing.

- Public players join via the site's URL and a six-digit PIN.
- Host uses the private access key once per browser (never commit the key to GitHub).
- Two Excel exports from the original Google Forms were imported as a static snapshot: 25 questions x 6 answers for both Alex and Doron.
- The Supabase Edge Function owns the game state and uses row-level database locks for room operations.
- Room data is in the database; no answer text is embedded in the publicly readable website.
- No self-voting. Each participant may vote once per question with an ordered top three. Authors receive 3 / 2 / 1 points.
- Rooms are synchronized by HTTP polling approximately every 1.85 seconds, not websocket push.

## Hosting

- Public page: https://redslovesgames.github.io/random-info-pages/friends/ranked/
- Backend: Supabase Edge Function `rank-riot` in existing project `bpudsyyepiminpdxlquz`.
- Database tables `rankriot_questions`, `rankriot_answers`, `rankriot_config`, `rankriot_rooms`. Tables are protected with RLS and explicit REVOKE for public/anon/authenticated.
- The public Edge Function accepts POST actions `ping`, `setup`, `create`, `join`, `vote`, `advance`, `state`. Access to `setup`, `create` and `advance` requires a private host key.

## Data updates

The workbook exports were imported on deployment. Later edits in the original Google Sheets are **not automatically synced**. Import a new batch into Supabase to refresh the source.

## Design limitations

Players select their response author name; there is no full account authentication, so someone who joins first under another name can reserve it. Share PINs privately.
The host key is stored in localStorage on the host's device and should not be used on public computers.
## Additional subjects and shared scoring

Nora and Mike are supported as separate 25-question modes; import their questions and answers privately using the existing tables. They require 25 questions with at least four nonempty answers each. Double features include Alex + Doron and Nora + Mike (50 rounds each). New rooms use scoring version 2; existing rooms and archives retain their original scores. Each matching answer earns 66% of the other answer's direct points, rounded to the nearest 0.5 per source. Own ballots cannot earn indirect credit, transfers do not cascade, and actual rank-vote counts remain unchanged. Normalized identical answers match automatically; reviewed paraphrases are stored as ordered author pairs in the private `rankriot_similar_answers` table for the same game and question. Review and refresh these pairs when replacing answers. Archived tallies record direct, similarity, and transfers separately.

Nora and Mike's PDF exports were imported with eight respondents (200 answers each). Cade is available in newly created rooms; existing rooms keep their original roster. New rooms permit nine participants, and subject modes do not fabricate responses for participants who did not submit the original forms. Answer text and reviewed pairs stay in the private database.

Mike → Nora mode runs 25 Mike rounds, a host-controlled halftime results screen, then 25 Nora rounds. Points carry over. Final standings and saved archives include separate subject leaderboards. Legacy room order is preserved.
