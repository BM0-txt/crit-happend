CREATE TABLE mix_bin(
 game_id TEXT REFERENCES games, id TEXT, name TEXT NOT NULL, scene TEXT,
 autoplay INTEGER NOT NULL, tracks TEXT NOT NULL CHECK(json_type(tracks)='array'),
 actor TEXT NOT NULL REFERENCES identities, removed INTEGER NOT NULL,
 PRIMARY KEY(game_id,id)
) STRICT;
CREATE TABLE mark_bin(
 game_id TEXT, map_id TEXT, id TEXT, author TEXT NOT NULL, private INTEGER NOT NULL,
 data TEXT NOT NULL CHECK(json_type(data)='object'), actor TEXT NOT NULL REFERENCES identities, removed INTEGER NOT NULL,
 PRIMARY KEY(game_id,map_id,id),
 FOREIGN KEY(game_id,map_id) REFERENCES maps ON DELETE CASCADE,
 FOREIGN KEY(game_id,author) REFERENCES memberships ON DELETE CASCADE
) STRICT;
PRAGMA user_version=15;
