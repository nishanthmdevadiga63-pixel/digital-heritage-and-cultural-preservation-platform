-- Counts for the administrator's insights. Nothing here identifies a visitor: only daily totals and per-place totals.
CREATE TABLE site_visit_day (
    day    DATE    PRIMARY KEY,
    visits INTEGER NOT NULL DEFAULT 0 CHECK (visits >= 0)
);

CREATE TABLE place_view (
    place_id       VARCHAR(60) PRIMARY KEY REFERENCES place (id) ON DELETE CASCADE,
    views          INTEGER     NOT NULL DEFAULT 0 CHECK (views >= 0),
    last_viewed_at TIMESTAMPTZ
);

ALTER TABLE site_visit_day ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_view     ENABLE ROW LEVEL SECURITY;
