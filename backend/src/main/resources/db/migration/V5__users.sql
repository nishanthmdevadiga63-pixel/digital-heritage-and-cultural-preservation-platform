-- Members of the site. A member signs in with a mobile number and a one-time code,
-- then creates a profile that ties them to their native place.
CREATE TABLE app_user (
    id                 BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Ten-digit Indian mobile number, without +91.
    phone              VARCHAR(10)  NOT NULL UNIQUE CHECK (phone ~ '^[6-9][0-9]{9}$'),
    role               VARCHAR(10)  NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    full_name          VARCHAR(100),
    -- Native place: the district is required once the profile is made, the town or village is free text.
    native_district_id VARCHAR(40)  REFERENCES district (id),
    native_town        VARCHAR(120),
    -- Optional: the heritage place in the catalogue the member grew up nearest to.
    native_place_id    VARCHAR(60)  REFERENCES place (id) ON DELETE SET NULL,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_login_at      TIMESTAMPTZ
);

CREATE INDEX app_user_native_district_idx ON app_user (native_district_id);

-- Sign-in sessions. Only a SHA-256 hash of each token is stored.
CREATE TABLE user_session (
    token_hash  CHAR(64)    PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX user_session_user_idx ON user_session (user_id);

-- The site administrator. The profile is completed at first sign-in.
INSERT INTO app_user (phone, role, full_name) VALUES ('9999999999', 'ADMIN', 'Administrator');

ALTER TABLE app_user     ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_session ENABLE ROW LEVEL SECURITY;
