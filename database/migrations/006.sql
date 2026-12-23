CREATE TABLE economy(
 game_id TEXT PRIMARY KEY REFERENCES games,
 version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 state TEXT NOT NULL DEFAULT '{}' CHECK(json_type(state)='object')
) STRICT;
INSERT INTO economy(game_id) SELECT id FROM games;
CREATE TRIGGER initial_economy AFTER INSERT ON games BEGIN
 INSERT INTO economy(game_id) VALUES(NEW.id);
END;
CREATE TABLE inventory_log(
 game_id TEXT REFERENCES games, version INTEGER, action_id TEXT NOT NULL,
 actor TEXT NOT NULL REFERENCES identities, session_id TEXT,
 entry TEXT NOT NULL CHECK(json_type(entry)='object'),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,version), UNIQUE(game_id,action_id),
 FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
PRAGMA user_version=6;
