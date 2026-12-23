CREATE TABLE accounts(
 id TEXT PRIMARY KEY, username TEXT NOT NULL, login_key TEXT UNIQUE NOT NULL,
 salt BLOB NOT NULL, password_hash BLOB NOT NULL,
 display_name TEXT NOT NULL, language TEXT NOT NULL CHECK(language IN ('hr','en')),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;

-- Guests have an anonymous identity, never an account or a persistent profile.
CREATE TABLE identities(
 id TEXT PRIMARY KEY, account_id TEXT UNIQUE REFERENCES accounts(id)
) STRICT;

CREATE TABLE auth_sessions(
 digest TEXT PRIMARY KEY, identity_id TEXT NOT NULL REFERENCES identities(id),
 expires INTEGER NOT NULL
) STRICT;
CREATE INDEX auth_expiry ON auth_sessions(expires);

CREATE TABLE memberships(
 game_id TEXT REFERENCES games(id), identity_id TEXT REFERENCES identities(id),
 role TEXT NOT NULL CHECK(role IN ('dm','co-dm','player','guest')),
 read_all INTEGER NOT NULL DEFAULT 0 CHECK(read_all IN (0,1)),
 edit_all INTEGER NOT NULL DEFAULT 0 CHECK(edit_all IN (0,1)),
 CHECK(role='co-dm' OR (read_all=0 AND edit_all=0)),
 CHECK(edit_all<=read_all),
 PRIMARY KEY(game_id,identity_id)
) STRICT;
CREATE UNIQUE INDEX one_dm ON memberships(game_id) WHERE role='dm';
CREATE UNIQUE INDEX single_guest_game ON memberships(identity_id) WHERE role='guest';

CREATE TABLE character_owners(
 game_id TEXT, template_id TEXT, identity_id TEXT NOT NULL,
 PRIMARY KEY(game_id,template_id),
 FOREIGN KEY(game_id,template_id) REFERENCES game_characters,
 FOREIGN KEY(game_id,identity_id) REFERENCES memberships ON DELETE CASCADE
) STRICT;

CREATE TABLE account_history(
 seq INTEGER PRIMARY KEY, actor TEXT NOT NULL REFERENCES identities(id),
 subject TEXT NOT NULL REFERENCES identities(id), game_id TEXT REFERENCES games(id),
 action TEXT NOT NULL, changes TEXT NOT NULL CHECK(json_valid(changes)),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
PRAGMA user_version=2;
