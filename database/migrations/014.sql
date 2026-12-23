CREATE TABLE note_versions(
 game_id TEXT, note TEXT, version INTEGER, actor TEXT REFERENCES identities, action TEXT NOT NULL,
 content TEXT NOT NULL, audience TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,note,version),
 FOREIGN KEY(game_id,note) REFERENCES journal ON DELETE CASCADE
) STRICT;
INSERT INTO note_versions SELECT game_id,id,version,author,'initial',content,audience,created FROM journal WHERE kind='note';
CREATE TRIGGER first_note AFTER INSERT ON journal WHEN NEW.kind='note' BEGIN
 INSERT INTO note_versions(game_id,note,version,actor,action,content,audience)
 VALUES(NEW.game_id,NEW.id,NEW.version,NEW.author,'initial',NEW.content,NEW.audience);
END;
CREATE TRIGGER edit_note AFTER UPDATE ON journal WHEN NEW.kind='note' BEGIN
 INSERT INTO note_versions(game_id,note,version,actor,action,content,audience)
 VALUES(NEW.game_id,NEW.id,NEW.version,NEW.author,'edit',NEW.content,NEW.audience);
END;
CREATE TABLE note_bin(
 game_id TEXT, note TEXT, actor TEXT REFERENCES identities, removed INTEGER NOT NULL,
 PRIMARY KEY(game_id,note), FOREIGN KEY(game_id,note) REFERENCES journal ON DELETE CASCADE
) STRICT;
CREATE TABLE bin_policy(game_id TEXT PRIMARY KEY REFERENCES games,days INTEGER CHECK(days BETWEEN 0 AND 3650)) STRICT;
CREATE TABLE recovery_run(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1), started INTEGER NOT NULL, ended INTEGER, interrupted INTEGER, heartbeat INTEGER NOT NULL
) STRICT;
CREATE TABLE imported_campaigns(
 digest TEXT PRIMARY KEY, game_id TEXT REFERENCES games, created TEXT DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE note_conflicts(
 game_id TEXT, note TEXT, author TEXT REFERENCES identities, version INTEGER, proposed TEXT NOT NULL,
 created TEXT DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,note,author),
 FOREIGN KEY(game_id,note) REFERENCES journal ON DELETE CASCADE
) STRICT;
CREATE TRIGGER clear_proposal AFTER UPDATE ON journal BEGIN
 DELETE FROM note_conflicts WHERE game_id=NEW.game_id AND note=NEW.id;
END;
PRAGMA user_version=14;
