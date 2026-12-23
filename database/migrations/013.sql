CREATE TABLE checkpoints(
 game_id TEXT REFERENCES games, id TEXT, author TEXT REFERENCES identities,
 kind TEXT NOT NULL CHECK(kind IN ('named','temporary','before','after','safety')),
 title TEXT NOT NULL, description TEXT NOT NULL,
 created INTEGER NOT NULL, session_id TEXT, elapsed INTEGER NOT NULL,
 preview TEXT NOT NULL CHECK(json_type(preview)='object'),
 digest TEXT NOT NULL, payload BLOB NOT NULL,
 PRIMARY KEY(game_id,id), FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
CREATE INDEX checkpoint_time ON checkpoints(game_id,kind,created);
CREATE TABLE draft_versions(
 game_id TEXT, owner TEXT, document TEXT, version INTEGER, content TEXT NOT NULL,
 created INTEGER NOT NULL, restored_from INTEGER,
 PRIMARY KEY(game_id,owner,document,version),
 FOREIGN KEY(game_id,owner) REFERENCES memberships(game_id,identity_id) ON DELETE CASCADE
) STRICT;
PRAGMA user_version=13;
