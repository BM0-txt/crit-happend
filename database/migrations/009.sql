CREATE TABLE maps(
 game_id TEXT REFERENCES games, id TEXT, title TEXT NOT NULL, asset TEXT,
 version INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL CHECK(json_type(state)='object'),
 PRIMARY KEY(game_id,id), FOREIGN KEY(game_id,asset) REFERENCES game_assets
) STRICT;
CREATE INDEX map_image ON maps(game_id,asset);
CREATE TABLE map_views(
 game_id TEXT, viewer TEXT, map_id TEXT NOT NULL, camera TEXT NOT NULL DEFAULT '{}',
 PRIMARY KEY(game_id,viewer), FOREIGN KEY(game_id,map_id) REFERENCES maps
) STRICT;
CREATE TABLE map_marks(
 game_id TEXT, map_id TEXT, id TEXT, author TEXT NOT NULL,
 private INTEGER NOT NULL, expires INTEGER, data TEXT NOT NULL,
 PRIMARY KEY(game_id,map_id,id), FOREIGN KEY(game_id,map_id) REFERENCES maps,
 FOREIGN KEY(game_id,author) REFERENCES memberships ON DELETE CASCADE
) STRICT;
CREATE TABLE map_saves(
 game_id TEXT, map_id TEXT, name TEXT, state TEXT NOT NULL, marks TEXT NOT NULL,
 PRIMARY KEY(game_id,map_id,name), FOREIGN KEY(game_id,map_id) REFERENCES maps
) STRICT;
CREATE TABLE map_log(
 game_id TEXT, map_id TEXT, version INTEGER, action_id TEXT NOT NULL, actor TEXT REFERENCES identities,
 action TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,map_id,version), UNIQUE(game_id,action_id),
 FOREIGN KEY(game_id,map_id) REFERENCES maps
) STRICT;
CREATE TRIGGER remove_map_view AFTER DELETE ON memberships BEGIN
 DELETE FROM map_views WHERE game_id=OLD.game_id AND viewer=OLD.identity_id;
END;
PRAGMA user_version=9;
