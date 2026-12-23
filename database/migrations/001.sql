CREATE TABLE IF NOT EXISTS rolls(
  version INTEGER PRIMARY KEY, id TEXT UNIQUE, value INTEGER, created TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE campaigns(id TEXT PRIMARY KEY, title TEXT NOT NULL) STRICT;
CREATE TABLE scenes(
  campaign_id TEXT REFERENCES campaigns, id TEXT, title TEXT NOT NULL,
  PRIMARY KEY(campaign_id,id)
) STRICT;
CREATE TABLE character_templates(
  campaign_id TEXT REFERENCES campaigns, id TEXT, name TEXT NOT NULL,
  PRIMARY KEY(campaign_id,id)
) STRICT;
CREATE TABLE games(
  id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL REFERENCES campaigns,
  scene_id TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1)),
  UNIQUE(id,campaign_id), FOREIGN KEY(campaign_id,scene_id) REFERENCES scenes
) STRICT;
CREATE TABLE game_characters(
  game_id TEXT, campaign_id TEXT NOT NULL, template_id TEXT,
  sheet TEXT NOT NULL DEFAULT '{}' CHECK(json_type(sheet)='object'),
  version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
  PRIMARY KEY(game_id,template_id),
  FOREIGN KEY(game_id,campaign_id) REFERENCES games(id,campaign_id),
  FOREIGN KEY(campaign_id,template_id) REFERENCES character_templates
) STRICT;
CREATE TABLE sessions(
  game_id TEXT REFERENCES games, id TEXT, title TEXT NOT NULL,
  PRIMARY KEY(game_id,id)
) STRICT;
CREATE TABLE events(
  seq INTEGER PRIMARY KEY AUTOINCREMENT, game_id TEXT NOT NULL, session_id TEXT NOT NULL,
  action_id TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)),
  created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(game_id,action_id), FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
CREATE INDEX session_history ON events(game_id,session_id,seq);
-- Only the phase 01 prototype writes to rolls.
CREATE TRIGGER log_preview_roll AFTER INSERT ON rolls BEGIN
  INSERT INTO events(game_id,session_id,action_id,kind,payload,created)
  VALUES('preview','preview',NEW.id,'d20',json_object('version',NEW.version,'value',NEW.value),NEW.created);
END;
