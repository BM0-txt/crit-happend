-- Short-lived state that used to live in the server's memory. It moves here so
-- that several server instances see the same thing. None of it belongs in
-- checkpoints or campaign exports.
CREATE TABLE presence(
 game_id TEXT NOT NULL, identity_id TEXT NOT NULL, until INTEGER NOT NULL,
 PRIMARY KEY(game_id,identity_id),
 FOREIGN KEY(game_id,identity_id) REFERENCES memberships ON DELETE CASCADE
) STRICT;
CREATE TABLE screens(
 game_id TEXT PRIMARY KEY REFERENCES games ON DELETE CASCADE,
 run TEXT NOT NULL, version INTEGER NOT NULL, card TEXT
) STRICT;
CREATE TABLE login_attempts(
 key TEXT PRIMARY KEY, started INTEGER NOT NULL, count INTEGER NOT NULL
) STRICT;
PRAGMA user_version=19;
