CREATE TABLE books (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner TEXT NOT NULL,
 body TEXT NOT NULL CHECK(json_valid(body)),
 revision TEXT NOT NULL,
 cover_key TEXT
);
