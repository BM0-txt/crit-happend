CREATE TABLE character_choices(
 game_id TEXT NOT NULL, applicant TEXT NOT NULL, character TEXT NOT NULL,
 request TEXT NOT NULL UNIQUE,
 PRIMARY KEY(game_id,applicant),
 FOREIGN KEY(game_id,applicant) REFERENCES memberships ON DELETE CASCADE,
 FOREIGN KEY(game_id,character) REFERENCES game_characters ON DELETE CASCADE
) STRICT;
CREATE TRIGGER resolve_choice AFTER INSERT ON character_owners BEGIN
 DELETE FROM character_choices WHERE game_id=NEW.game_id AND (character=NEW.template_id OR applicant=NEW.identity_id);
END;
CREATE TRIGGER resolve_reassignment AFTER UPDATE OF identity_id ON character_owners BEGIN
 DELETE FROM character_choices WHERE game_id=NEW.game_id AND applicant=NEW.identity_id;
END;
PRAGMA user_version=18;
