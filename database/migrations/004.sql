-- Prepared PCs remain in game_characters. Other actors live only in their game.
CREATE TABLE cast_members(
 game_id TEXT REFERENCES games, id TEXT,
 kind TEXT NOT NULL CHECK(kind IN ('npc','enemy','companion','pet','summon','ghost')),
 parent_character TEXT, source_id TEXT,
 sheet TEXT NOT NULL CHECK(json_type(sheet)='object'),
 version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 PRIMARY KEY(game_id,id),
 FOREIGN KEY(game_id,parent_character) REFERENCES game_characters(game_id,template_id),
 CHECK(parent_character IS NULL OR kind IN ('companion','pet','summon'))
) STRICT;
CREATE VIEW sheets AS
 SELECT game_id,template_id AS id,'pc' AS kind,template_id AS parent_character,sheet,version FROM game_characters
 UNION ALL SELECT game_id,id,kind,parent_character,sheet,version FROM cast_members;

CREATE TABLE sheet_history(
 game_id TEXT REFERENCES games, character TEXT, version INTEGER,
 actor TEXT REFERENCES identities, sheet TEXT NOT NULL CHECK(json_type(sheet)='object'),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,character,version)
) STRICT;
INSERT INTO sheet_history(game_id,character,version,sheet)
 SELECT game_id,id,version,sheet FROM sheets;
CREATE TRIGGER first_pc_snapshot AFTER INSERT ON game_characters BEGIN
 INSERT INTO sheet_history(game_id,character,version,sheet)
 VALUES(NEW.game_id,NEW.template_id,NEW.version,NEW.sheet);
END;
CREATE TABLE sheet_requests(
 id TEXT PRIMARY KEY, game_id TEXT NOT NULL REFERENCES games, character TEXT NOT NULL,
 applicant TEXT NOT NULL REFERENCES identities, base_version INTEGER NOT NULL,
 changes TEXT NOT NULL CHECK(json_type(changes)='object'),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','stale')),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(game_id,character,base_version) REFERENCES sheet_history(game_id,character,version)
) STRICT;
CREATE INDEX review_queue ON sheet_requests(game_id,status);
CREATE TRIGGER expire_removed_requests AFTER DELETE ON memberships BEGIN
 UPDATE sheet_requests SET status='stale' WHERE game_id=OLD.game_id AND applicant=OLD.identity_id AND status='pending';
END;
PRAGMA user_version=4;
