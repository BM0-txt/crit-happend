CREATE TABLE game_settings(
 game_id TEXT PRIMARY KEY REFERENCES games, title TEXT NOT NULL,
 parent TEXT REFERENCES games, locked INTEGER NOT NULL DEFAULT 0 CHECK(locked IN (0,1))
) STRICT;
INSERT INTO game_settings(game_id,title) SELECT g.id,c.title FROM games g JOIN campaigns c ON c.id=g.campaign_id;
CREATE TABLE bans(
 game_id TEXT REFERENCES games, identity_id TEXT REFERENCES identities,
 PRIMARY KEY(game_id,identity_id)
) STRICT;
CREATE TABLE invites(
 id TEXT PRIMARY KEY, game_id TEXT NOT NULL REFERENCES games, digest TEXT UNIQUE NOT NULL,
 target TEXT REFERENCES accounts, expires INTEGER NOT NULL, max_uses INTEGER NOT NULL CHECK(max_uses>0),
 uses INTEGER NOT NULL DEFAULT 0 CHECK(uses BETWEEN 0 AND max_uses),
 approval INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0, UNIQUE(game_id,id)
) STRICT;
CREATE TABLE requests(
 id TEXT PRIMARY KEY, game_id TEXT NOT NULL REFERENCES games, applicant TEXT NOT NULL REFERENCES accounts,
 invite TEXT, guest TEXT REFERENCES identities, state TEXT NOT NULL CHECK(state IN ('pending','accepted','rejected')),
 CHECK((invite IS NULL)<>(guest IS NULL)), FOREIGN KEY(game_id,invite) REFERENCES invites(game_id,id)
) STRICT;
CREATE UNIQUE INDEX one_request ON requests(game_id,applicant) WHERE state='pending';
CREATE UNIQUE INDEX one_redemption ON requests(invite,applicant) WHERE state='accepted';
ALTER TABLE sessions ADD COLUMN status TEXT NOT NULL DEFAULT 'ended' CHECK(status IN ('scheduled','active','paused','ended'));
ALTER TABLE sessions ADD COLUMN scheduled INTEGER;
ALTER TABLE sessions ADD COLUMN started INTEGER;
ALTER TABLE sessions ADD COLUMN running_since INTEGER;
ALTER TABLE sessions ADD COLUMN elapsed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN ended INTEGER;
ALTER TABLE sessions ADD COLUMN summary TEXT;
CREATE UNIQUE INDEX one_session ON sessions(game_id) WHERE status IN ('active','paused');
CREATE TABLE attendance(
 game_id TEXT, session_id TEXT, participant TEXT REFERENCES identities,
 present INTEGER NOT NULL CHECK(present IN (0,1)),
 PRIMARY KEY(game_id,session_id,participant), FOREIGN KEY(game_id,session_id) REFERENCES sessions
) STRICT;
CREATE TABLE delegation(
 game_id TEXT, session_id TEXT, character TEXT, controller TEXT,
 PRIMARY KEY(game_id,session_id,character),
 FOREIGN KEY(game_id,session_id) REFERENCES sessions,
 FOREIGN KEY(game_id,character) REFERENCES character_owners ON DELETE CASCADE,
 FOREIGN KEY(game_id,controller) REFERENCES memberships ON DELETE CASCADE
) STRICT;
CREATE TRIGGER clear_delegation AFTER UPDATE OF identity_id ON character_owners BEGIN
 DELETE FROM delegation WHERE game_id=NEW.game_id AND character=NEW.template_id;
END;
PRAGMA user_version=3;
