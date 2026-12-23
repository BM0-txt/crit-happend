CREATE TABLE combat_state(
 game_id TEXT PRIMARY KEY REFERENCES games,
 version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 state TEXT NOT NULL DEFAULT '{}' CHECK(json_type(state)='object')
) STRICT;
INSERT INTO combat_state(game_id) SELECT id FROM games;
CREATE TRIGGER initial_combat AFTER INSERT ON games BEGIN
 INSERT INTO combat_state(game_id) VALUES(NEW.id);
END;
CREATE TABLE combat_log(
 game_id TEXT REFERENCES games, version INTEGER, action_id TEXT NOT NULL,
 actor TEXT NOT NULL REFERENCES identities, session_id TEXT,
 audience TEXT NOT NULL CHECK(audience IN ('dm','private','all')),
 entry TEXT NOT NULL CHECK(json_type(entry)='object'), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,version), UNIQUE(game_id,action_id),
 FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
CREATE TABLE dice_presets(
 game_id TEXT REFERENCES games, actor TEXT REFERENCES identities, name TEXT,
 formula TEXT NOT NULL, PRIMARY KEY(game_id,actor,name)
) STRICT;
CREATE TABLE encounter_templates(
 game_id TEXT REFERENCES games, name TEXT, title TEXT NOT NULL,
 participants TEXT NOT NULL CHECK(json_type(participants)='array'),
 PRIMARY KEY(game_id,name)
) STRICT;
PRAGMA user_version=7;
