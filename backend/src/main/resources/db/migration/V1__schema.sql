CREATE TABLE place (
    id                VARCHAR(60)  PRIMARY KEY,
    name              VARCHAR(150) NOT NULL,
    name_kn           VARCHAR(150) NOT NULL,
    type              VARCHAR(60)  NOT NULL,
    district          VARCHAR(80)  NOT NULL,
    district_kn       VARCHAR(80)  NOT NULL,
    district_conflict VARCHAR(500),
    summary           VARCHAR(600) NOT NULL,
    architecture      VARCHAR(4000) NOT NULL,
    environment       VARCHAR(2000),
    latitude          DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude         DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    visit_hours       VARCHAR(300),
    visit_verified    BOOLEAN      NOT NULL DEFAULT FALSE,
    visit_note        VARCHAR(1000) NOT NULL,
    visit_date        DATE,
    visit_time        TIME,
    visit_latitude    DOUBLE PRECISION,
    visit_longitude   DOUBLE PRECISION,
    visit_photo       VARCHAR(500),
    sort_order        INTEGER      NOT NULL DEFAULT 0
);

CREATE TABLE history_entry (
    place_id    VARCHAR(60)   NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    position    INTEGER       NOT NULL,
    period      VARCHAR(80)   NOT NULL,
    description VARCHAR(2000) NOT NULL,
    PRIMARY KEY (place_id, position)
);

CREATE TABLE culture_note (
    place_id    VARCHAR(60)   NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    position    INTEGER       NOT NULL,
    description VARCHAR(2000) NOT NULL,
    PRIMARY KEY (place_id, position)
);

CREATE TABLE place_image (
    place_id    VARCHAR(60)  NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    position    INTEGER      NOT NULL,
    file        VARCHAR(500) NOT NULL,
    author      VARCHAR(300) NOT NULL,
    licence     VARCHAR(100) NOT NULL,
    licence_url VARCHAR(500),
    source_url  VARCHAR(600) NOT NULL,
    PRIMARY KEY (place_id, position)
);

CREATE TABLE place_source (
    place_id VARCHAR(60)  NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    position INTEGER      NOT NULL,
    title    VARCHAR(300) NOT NULL,
    url      VARCHAR(600) NOT NULL,
    licence  VARCHAR(100),
    accessed DATE         NOT NULL,
    PRIMARY KEY (place_id, position)
);

CREATE TABLE observation (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    place_id    VARCHAR(60)   NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    item        VARCHAR(30)   NOT NULL
        CHECK (item IN ('CLEANLINESS', 'MAINTENANCE', 'VISITOR_FACILITIES', 'PROBLEMS_SEEN')),
    note        VARCHAR(1000) NOT NULL,
    rating      INTEGER       CHECK (rating BETWEEN 1 AND 5),
    observed_on DATE          NOT NULL,
    observer    VARCHAR(120)  NOT NULL
);
CREATE INDEX observation_place_idx ON observation (place_id, observed_on DESC);

CREATE TABLE survey_question (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    place_id   VARCHAR(60)  NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    sort_order INTEGER      NOT NULL DEFAULT 0,
    prompt     VARCHAR(500) NOT NULL,
    type       VARCHAR(20)  NOT NULL CHECK (type IN ('CHOICE', 'RATING', 'TEXT'))
);
CREATE INDEX survey_question_place_idx ON survey_question (place_id, sort_order);

CREATE TABLE survey_option (
    question_id BIGINT       NOT NULL REFERENCES survey_question (id) ON DELETE CASCADE,
    position    INTEGER      NOT NULL,
    label       VARCHAR(200) NOT NULL,
    PRIMARY KEY (question_id, position)
);

-- No names, phone numbers or other personal details are stored with survey answers.
CREATE TABLE survey_response (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    place_id        VARCHAR(60) NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    respondent_type VARCHAR(30) NOT NULL
        CHECK (respondent_type IN ('LOCAL_PERSON', 'VISITOR', 'GUIDE_OR_SHOPKEEPER', 'AUTHORITY', 'OTHER')),
    submitted_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX survey_response_place_idx ON survey_response (place_id);

CREATE TABLE survey_answer (
    response_id BIGINT NOT NULL REFERENCES survey_response (id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES survey_question (id) ON DELETE CASCADE,
    answer      VARCHAR(1000) NOT NULL,
    PRIMARY KEY (response_id, question_id)
);
CREATE INDEX survey_answer_question_idx ON survey_answer (question_id);

-- Defence in depth on Supabase: with row level security on and no policies,
-- the public API keys can read nothing. The backend connects as the table owner.
ALTER TABLE place            ENABLE ROW LEVEL SECURITY;
ALTER TABLE history_entry    ENABLE ROW LEVEL SECURITY;
ALTER TABLE culture_note     ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_image      ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_source     ENABLE ROW LEVEL SECURITY;
ALTER TABLE observation      ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_question  ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_option    ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_response  ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_answer    ENABLE ROW LEVEL SECURITY;
