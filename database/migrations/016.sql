CREATE TABLE polls(
  game_id TEXT NOT NULL, session_id TEXT NOT NULL, id TEXT NOT NULL,
  question TEXT NOT NULL, options TEXT NOT NULL CHECK(json_type(options)='array'),
  counts TEXT NOT NULL CHECK(json_type(counts)='array'),
  anonymous INTEGER NOT NULL CHECK(anonymous IN (0,1)),
  created INTEGER NOT NULL, deadline INTEGER, closed INTEGER,
  PRIMARY KEY(game_id,id),
  FOREIGN KEY(game_id,session_id) REFERENCES sessions ON DELETE CASCADE
) STRICT;
CREATE TABLE poll_voters(
  game_id TEXT NOT NULL, poll TEXT NOT NULL, voter TEXT NOT NULL REFERENCES identities,
  label TEXT NOT NULL, voted INTEGER NOT NULL DEFAULT 0 CHECK(voted IN (0,1)),
  public_choice INTEGER,
  PRIMARY KEY(game_id,poll,voter),
  FOREIGN KEY(game_id,poll) REFERENCES polls ON DELETE CASCADE
) STRICT;
CREATE INDEX polls_by_session ON polls(game_id,session_id);
CREATE INDEX polls_by_voter ON poll_voters(game_id,voter);
PRAGMA user_version=16;
