CREATE TABLE media_files(
 hash TEXT PRIMARY KEY CHECK(length(hash)=64 AND hash NOT GLOB '*[^0-9a-f]*'),
 mime TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>0)
) STRICT;
CREATE TABLE assets(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts, kind TEXT NOT NULL CHECK(kind IN ('image','audio')),
 name TEXT NOT NULL, folder TEXT NOT NULL, tags TEXT NOT NULL, categories TEXT NOT NULL,
 favorite INTEGER NOT NULL DEFAULT 0, latest INTEGER NOT NULL DEFAULT 1, library_revision INTEGER NOT NULL DEFAULT 1,
 touched INTEGER NOT NULL, trashed INTEGER
) STRICT;
CREATE INDEX asset_owner ON assets(owner,trashed,touched);
CREATE TABLE asset_versions(
 asset TEXT REFERENCES assets, revision INTEGER, hash TEXT NOT NULL REFERENCES media_files,
 created INTEGER NOT NULL, PRIMARY KEY(asset,revision)
) STRICT;
CREATE INDEX media_usage ON asset_versions(hash);
CREATE TABLE game_assets(
 game_id TEXT REFERENCES games, asset TEXT, revision INTEGER NOT NULL,
 audience TEXT NOT NULL DEFAULT 'dm' CHECK(audience IN ('dm','all','selected','screen')),
 links TEXT NOT NULL DEFAULT '[]', image_settings TEXT NOT NULL DEFAULT '{}',
 PRIMARY KEY(game_id,asset), FOREIGN KEY(asset,revision) REFERENCES asset_versions
) STRICT;
CREATE TABLE asset_readers(
 game_id TEXT, asset TEXT, reader TEXT,
 PRIMARY KEY(game_id,asset,reader),
 FOREIGN KEY(game_id,asset) REFERENCES game_assets ON DELETE CASCADE,
 FOREIGN KEY(game_id,reader) REFERENCES memberships ON DELETE CASCADE
) STRICT;
CREATE TABLE soundscapes(
 game_id TEXT REFERENCES games, id TEXT, name TEXT NOT NULL, scene TEXT, autoplay INTEGER NOT NULL,
 PRIMARY KEY(game_id,id), FOREIGN KEY(game_id,scene) REFERENCES story_nodes
) STRICT;
CREATE TABLE sound_tracks(
 game_id TEXT, mix TEXT, position INTEGER, asset TEXT NOT NULL, settings TEXT NOT NULL,
 PRIMARY KEY(game_id,mix,position),
 FOREIGN KEY(game_id,mix) REFERENCES soundscapes ON DELETE CASCADE,
 FOREIGN KEY(game_id,asset) REFERENCES game_assets
) STRICT;
CREATE TABLE playback(
 game_id TEXT PRIMARY KEY REFERENCES games, mix TEXT, mode TEXT NOT NULL, started INTEGER,
 version INTEGER NOT NULL DEFAULT 0,
 FOREIGN KEY(game_id,mix) REFERENCES soundscapes
) STRICT;
CREATE TABLE channel_levels(
 game_id TEXT, listener TEXT, levels TEXT NOT NULL,
 PRIMARY KEY(game_id,listener), FOREIGN KEY(game_id,listener) REFERENCES memberships ON DELETE CASCADE
) STRICT;
CREATE TABLE library_filters(
 owner TEXT REFERENCES accounts, name TEXT, criteria TEXT NOT NULL, PRIMARY KEY(owner,name)
) STRICT;
CREATE TRIGGER scene_audio AFTER UPDATE OF current_node ON story_state
WHEN OLD.current_node<>NEW.current_node BEGIN
 UPDATE playback SET mix=NULL,started=NULL,version=version+1
 WHERE game_id=NEW.game_id AND mix IN (
    SELECT id FROM soundscapes WHERE game_id=OLD.game_id AND scene=OLD.current_node AND autoplay=1
 ) AND NOT EXISTS(SELECT 1 FROM soundscapes WHERE game_id=NEW.game_id AND scene=NEW.current_node AND autoplay=1);
 INSERT INTO playback(game_id,mix,mode,started,version)
 SELECT game_id,id,'online',CAST(unixepoch('subsec')*1000 AS INTEGER),1 FROM soundscapes
 WHERE game_id=NEW.game_id AND scene=NEW.current_node AND autoplay=1
 ON CONFLICT(game_id) DO UPDATE SET mix=excluded.mix,started=excluded.started,version=playback.version+1;
END;
PRAGMA user_version=8;
