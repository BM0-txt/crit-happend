-- Local story definitions never modify the shared campaign template.
CREATE TABLE story_nodes(
 game_id TEXT REFERENCES games, id TEXT, kind TEXT NOT NULL
 CHECK(kind IN ('scene','ending','decision','dialogue','event','quest')),
 definition TEXT NOT NULL CHECK(json_type(definition)='object'),
 PRIMARY KEY(game_id,id)
) STRICT;
CREATE TABLE story_state(
 game_id TEXT PRIMARY KEY REFERENCES games, current_node TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 0, world TEXT NOT NULL DEFAULT '{}' CHECK(json_type(world)='object'),
 FOREIGN KEY(game_id,current_node) REFERENCES story_nodes
) STRICT;
CREATE TABLE story_log(
 game_id TEXT REFERENCES games, version INTEGER, action_id TEXT NOT NULL,
 actor TEXT NOT NULL REFERENCES identities, session_id TEXT,
 entry TEXT NOT NULL CHECK(json_type(entry)='object'), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,version), UNIQUE(game_id,action_id),
 FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;

INSERT INTO story_nodes
 SELECT g.id,s.id,'scene',json_object('title',s.title,'public',json(CASE WHEN s.id=g.scene_id THEN 'true' ELSE 'false' END))
 FROM games g JOIN scenes s ON s.campaign_id=g.campaign_id;
INSERT INTO story_state(game_id,current_node) SELECT id,scene_id FROM games;
CREATE TRIGGER initial_story AFTER INSERT ON games BEGIN
 INSERT INTO story_nodes SELECT NEW.id,id,'scene',json_object('title',title,'public',json(CASE WHEN id=NEW.scene_id THEN 'true' ELSE 'false' END))
 FROM scenes WHERE campaign_id=NEW.campaign_id;
 INSERT INTO story_state(game_id,current_node) VALUES(NEW.id,NEW.scene_id);
END;
PRAGMA user_version=5;
