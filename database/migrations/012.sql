CREATE TABLE journal_preferences(
 game_id TEXT, actor TEXT, settings TEXT NOT NULL CHECK(json_type(settings)='object'),
 PRIMARY KEY(game_id,actor),
 FOREIGN KEY(game_id,actor) REFERENCES memberships(game_id,identity_id) ON DELETE CASCADE
) STRICT;
CREATE TABLE journal_receipts(
 game_id TEXT, actor TEXT, source TEXT, acknowledged INTEGER, snooze INTEGER,
 PRIMARY KEY(game_id,actor,source),
 FOREIGN KEY(game_id,actor) REFERENCES memberships(game_id,identity_id) ON DELETE CASCADE
) STRICT;
CREATE TABLE journal_recaps(
 game_id TEXT REFERENCES games, id TEXT, author TEXT REFERENCES identities, target TEXT NOT NULL,
 session_id TEXT, text TEXT NOT NULL, intro TEXT NOT NULL, revision INTEGER NOT NULL,
 sources TEXT NOT NULL CHECK(json_type(sources)='array'),
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,id), FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
CREATE TABLE journal_branches(
 game_id TEXT PRIMARY KEY REFERENCES games, parent TEXT REFERENCES games,
 created TEXT DEFAULT CURRENT_TIMESTAMP
) STRICT;
INSERT INTO journal_branches SELECT game_id,parent,NULL FROM game_settings WHERE parent IS NOT NULL;
CREATE TRIGGER journal_branch AFTER INSERT ON game_settings WHEN NEW.parent IS NOT NULL BEGIN
 INSERT INTO journal_branches(game_id,parent) VALUES(NEW.game_id,NEW.parent);
END;
PRAGMA user_version=12;
