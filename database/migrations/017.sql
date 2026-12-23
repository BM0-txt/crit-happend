CREATE TABLE dm_layouts(
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  actor TEXT NOT NULL REFERENCES identities(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK(revision>0),
  config TEXT NOT NULL CHECK(json_valid(config)),
  PRIMARY KEY(game_id,actor)
) STRICT;
PRAGMA user_version=17;
