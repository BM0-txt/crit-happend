CREATE TABLE journal_policy(
 game_id TEXT PRIMARY KEY REFERENCES games,
 mode TEXT NOT NULL CHECK(mode IN ('private','monitored','disabled'))
) STRICT;
CREATE TABLE journal(
 game_id TEXT REFERENCES games, id TEXT, author TEXT NOT NULL REFERENCES identities,
 kind TEXT NOT NULL CHECK(kind IN ('event','note','message')),
 audience TEXT NOT NULL CHECK(audience IN ('all','private','selected','dm')),
 readers TEXT NOT NULL CHECK(json_type(readers)='array'),
 session_id TEXT, scene TEXT NOT NULL, minute INTEGER,
 content TEXT NOT NULL CHECK(json_type(content)='object'),
 version INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,id), FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
CREATE INDEX journal_time ON journal(game_id,session_id,created);
CREATE TABLE journal_reactions(
 game_id TEXT, entry TEXT, actor TEXT REFERENCES identities, emoji TEXT,
 PRIMARY KEY(game_id,entry,actor,emoji),
 FOREIGN KEY(game_id,entry) REFERENCES journal
) STRICT;
-- Keep original visibility and avoid copying sensitive logs into a second store.
CREATE VIEW journal_history AS
 SELECT game_id,'story:'||version AS id,actor AS author,session_id,created,'story' AS category,'dm' AS audience,entry FROM story_log
 UNION ALL SELECT game_id,'combat:'||version,actor,session_id,created,
 CASE WHEN json_extract(entry,'$.action')='roll' THEN 'roll' ELSE 'combat' END,audience,entry FROM combat_log
 UNION ALL SELECT game_id,'inventory:'||version,actor,session_id,created,'inventory','dm',entry FROM inventory_log
 UNION ALL SELECT game_id,'map:'||action_id,actor,NULL,created,'map','dm',json_object('map',map_id,'action',action,'version',version) FROM map_log
 UNION ALL SELECT h.game_id,'sheet:'||h.character||':'||h.version,h.actor,NULL,h.created,'sheet','dm',
 json_object('character',h.character,'before',json(p.sheet),'after',json(h.sheet))
 FROM sheet_history h LEFT JOIN sheet_history p ON p.game_id=h.game_id AND p.character=h.character AND p.version=h.version-1
 WHERE h.actor IS NOT NULL;
PRAGMA user_version=10;
