CREATE TABLE journal_tracks(
 game_id TEXT REFERENCES games, id TEXT, kind TEXT NOT NULL CHECK(kind IN ('quest','discovery')),
 version INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL CHECK(json_type(state)='object'),
 PRIMARY KEY(game_id,id)
) STRICT;
CREATE TABLE track_log(
 game_id TEXT, track TEXT, version INTEGER, actor TEXT REFERENCES identities,
 session_id TEXT, minute INTEGER, detail TEXT NOT NULL CHECK(json_type(detail)='object'),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,track,version),
 FOREIGN KEY(game_id,track) REFERENCES journal_tracks,
 FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
-- Expiration survives clock corrections, including time spent crafting.
CREATE TRIGGER expire_quests AFTER UPDATE OF world ON story_state
WHEN json_extract(NEW.world,'$.clock.enabled')=1 BEGIN
 UPDATE journal_tracks SET state=json_set(state,'$.status','expired'),version=version+1
 WHERE game_id=NEW.game_id AND kind='quest'
 AND json_extract(state,'$.status') IN ('locked','available','active','paused')
 AND json_extract(state,'$.deadline')<=json_extract(NEW.world,'$.clock.minute');
END;
CREATE TRIGGER record_expiration AFTER UPDATE OF state ON journal_tracks
WHEN json_extract(NEW.state,'$.status')='expired' AND json_extract(OLD.state,'$.status')!='expired' BEGIN
 INSERT INTO track_log(game_id,track,version,session_id,minute,detail)
 SELECT NEW.game_id,NEW.id,NEW.version,(SELECT id FROM sessions WHERE game_id=NEW.game_id AND status='active'),
 json_extract(world,'$.clock.minute'),json_object('action','expired','before',json_extract(OLD.state,'$.status'))
 FROM story_state WHERE game_id=NEW.game_id;
END;
PRAGMA user_version=11;
