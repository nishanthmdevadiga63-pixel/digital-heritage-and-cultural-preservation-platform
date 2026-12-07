-- Turns the pilot schema into a catalogue for the whole state.
-- Districts, kinds of place, dynasties and periods become lookup tables that places point to,
-- so browsing pages, filters and counts come straight from the database.

-- ---------------------------------------------------------------------------
-- Lookup tables
-- ---------------------------------------------------------------------------

CREATE TABLE division (
    id         VARCHAR(40)  PRIMARY KEY,
    name       VARCHAR(80)  NOT NULL UNIQUE,
    name_kn    VARCHAR(80)  NOT NULL,
    sort_order INTEGER      NOT NULL DEFAULT 0
);

CREATE TABLE district (
    id          VARCHAR(40)  PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name        VARCHAR(80)  NOT NULL UNIQUE,
    name_kn     VARCHAR(80)  NOT NULL,
    division_id VARCHAR(40)  NOT NULL REFERENCES division (id),
    headquarters VARCHAR(80) NOT NULL,
    note        VARCHAR(300)
);
CREATE INDEX district_division_idx ON district (division_id);

CREATE TABLE place_category (
    id          VARCHAR(40)  PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name        VARCHAR(60)  NOT NULL UNIQUE,
    plural      VARCHAR(60)  NOT NULL,
    sort_order  INTEGER      NOT NULL DEFAULT 0
);

-- Broad periods used for browsing. Years are CE; negative years are BCE.
CREATE TABLE era (
    id          VARCHAR(40)  PRIMARY KEY,
    name        VARCHAR(60)  NOT NULL UNIQUE,
    start_year  INTEGER,
    end_year    INTEGER,
    description VARCHAR(400) NOT NULL,
    sort_order  INTEGER      NOT NULL,
    CHECK (start_year IS NULL OR end_year IS NULL OR start_year <= end_year)
);

CREATE TABLE dynasty (
    id           VARCHAR(40)  PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name         VARCHAR(80)  NOT NULL UNIQUE,
    name_kn      VARCHAR(80),
    start_year   INTEGER,
    end_year     INTEGER,
    period_label VARCHAR(60)  NOT NULL,
    capital      VARCHAR(120),
    summary      VARCHAR(600) NOT NULL,
    source_url   VARCHAR(600) NOT NULL CHECK (source_url ~ '^https?://'),
    era_id       VARCHAR(40)  REFERENCES era (id),
    CHECK (start_year IS NULL OR end_year IS NULL OR start_year <= end_year)
);
CREATE INDEX dynasty_start_idx ON dynasty (start_year);

-- ---------------------------------------------------------------------------
-- Place: new columns and foreign keys
-- ---------------------------------------------------------------------------

ALTER TABLE place
    ADD COLUMN district_id   VARCHAR(40) REFERENCES district (id),
    ADD COLUMN category_id   VARCHAR(40) REFERENCES place_category (id),
    ADD COLUMN era_id        VARCHAR(40) REFERENCES era (id),
    ADD COLUMN period_label  VARCHAR(80),
    ADD COLUMN built_from    INTEGER,
    ADD COLUMN built_to      INTEGER,
    ADD COLUMN protection    VARCHAR(30) NOT NULL DEFAULT 'NOT_STATED'
        CHECK (protection IN ('UNESCO_WORLD_HERITAGE', 'ASI_NATIONAL', 'STATE_PROTECTED', 'NOT_STATED')),
    ADD COLUMN unesco        BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN town          VARCHAR(120),
    ADD COLUMN wikipedia_url VARCHAR(600) CHECK (wikipedia_url IS NULL OR wikipedia_url ~ '^https://'),
    ADD COLUMN wikidata_id   VARCHAR(20)  CHECK (wikidata_id IS NULL OR wikidata_id ~ '^Q[0-9]+$'),
    ADD COLUMN featured      BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD CONSTRAINT place_built_range CHECK (built_from IS NULL OR built_to IS NULL OR built_from <= built_to);

-- Missing descriptions are stored as missing and shown as such, never filled in.
ALTER TABLE place ALTER COLUMN architecture TYPE VARCHAR(6000), ALTER COLUMN architecture DROP NOT NULL;
ALTER TABLE place ALTER COLUMN name_kn DROP NOT NULL;
ALTER TABLE place ALTER COLUMN summary TYPE VARCHAR(900);

-- Which rulers built, extended or patronised a place. A place can have several.
CREATE TABLE place_dynasty (
    place_id   VARCHAR(60) NOT NULL REFERENCES place (id) ON DELETE CASCADE,
    dynasty_id VARCHAR(40) NOT NULL REFERENCES dynasty (id),
    position   INTEGER     NOT NULL,
    PRIMARY KEY (place_id, dynasty_id),
    UNIQUE (place_id, position)
);
CREATE INDEX place_dynasty_dynasty_idx ON place_dynasty (dynasty_id, place_id);

-- Photograph details used for layout and credits.
ALTER TABLE place_image
    ADD COLUMN width   INTEGER CHECK (width IS NULL OR width > 0),
    ADD COLUMN height  INTEGER CHECK (height IS NULL OR height > 0),
    ADD COLUMN caption VARCHAR(300);

-- Which revision of a source was read, so text can be traced exactly.
ALTER TABLE place_source ADD COLUMN revision_id BIGINT;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------

INSERT INTO division (id, name, name_kn, sort_order) VALUES
    ('bengaluru',  'Bengaluru',  'ಬೆಂಗಳೂರು', 0),
    ('mysuru',     'Mysuru',     'ಮೈಸೂರು',   1),
    ('belagavi',   'Belagavi',   'ಬೆಳಗಾವಿ',   2),
    ('kalaburagi', 'Kalaburagi', 'ಕಲಬುರಗಿ',  3);

INSERT INTO district (id, name, name_kn, division_id, headquarters, note) VALUES
    ('bagalkot',         'Bagalkot',         'ಬಾಗಲಕೋಟೆ',            'belagavi',   'Bagalkot', NULL),
    ('ballari',          'Ballari',          'ಬಳ್ಳಾರಿ',              'kalaburagi', 'Ballari', NULL),
    ('belagavi',         'Belagavi',         'ಬೆಳಗಾವಿ',              'belagavi',   'Belagavi', NULL),
    ('bengaluru-rural',  'Bengaluru Rural',  'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ',   'bengaluru',  'Devanahalli', NULL),
    ('bengaluru-urban',  'Bengaluru Urban',  'ಬೆಂಗಳೂರು ನಗರ',        'bengaluru',  'Bengaluru', NULL),
    ('bidar',            'Bidar',            'ಬೀದರ್',               'kalaburagi', 'Bidar', NULL),
    ('chamarajanagar',   'Chamarajanagar',   'ಚಾಮರಾಜನಗರ',          'mysuru',     'Chamarajanagar', NULL),
    ('chikkaballapur',   'Chikkaballapur',   'ಚಿಕ್ಕಬಳ್ಳಾಪುರ',        'bengaluru',  'Chikkaballapur', NULL),
    ('chikkamagaluru',   'Chikkamagaluru',   'ಚಿಕ್ಕಮಗಳೂರು',         'mysuru',     'Chikkamagaluru', NULL),
    ('chitradurga',      'Chitradurga',      'ಚಿತ್ರದುರ್ಗ',           'bengaluru',  'Chitradurga', NULL),
    ('dakshina-kannada', 'Dakshina Kannada', 'ದಕ್ಷಿಣ ಕನ್ನಡ',         'mysuru',     'Mangaluru', NULL),
    ('davanagere',       'Davanagere',       'ದಾವಣಗೆರೆ',            'bengaluru',  'Davanagere', NULL),
    ('dharwad',          'Dharwad',          'ಧಾರವಾಡ',              'belagavi',   'Dharwad', NULL),
    ('gadag',            'Gadag',            'ಗದಗ',                'belagavi',   'Gadag', NULL),
    ('hassan',           'Hassan',           'ಹಾಸನ',               'mysuru',     'Hassan', NULL),
    ('haveri',           'Haveri',           'ಹಾವೇರಿ',              'belagavi',   'Haveri', NULL),
    ('kalaburagi',       'Kalaburagi',       'ಕಲಬುರಗಿ',             'kalaburagi', 'Kalaburagi', NULL),
    ('kodagu',           'Kodagu',           'ಕೊಡಗು',               'mysuru',     'Madikeri', NULL),
    ('kolar',            'Kolar',            'ಕೋಲಾರ',              'bengaluru',  'Kolar', NULL),
    ('koppal',           'Koppal',           'ಕೊಪ್ಪಳ',              'kalaburagi', 'Koppal', NULL),
    ('mandya',           'Mandya',           'ಮಂಡ್ಯ',               'mysuru',     'Mandya', NULL),
    ('mysuru',           'Mysuru',           'ಮೈಸೂರು',              'mysuru',     'Mysuru', NULL),
    ('raichur',          'Raichur',          'ರಾಯಚೂರು',            'kalaburagi', 'Raichur', NULL),
    ('ramanagara',       'Ramanagara',       'ರಾಮನಗರ',             'bengaluru',  'Ramanagara', 'Renamed Bengaluru South in 2025.'),
    ('shivamogga',       'Shivamogga',       'ಶಿವಮೊಗ್ಗ',             'bengaluru',  'Shivamogga', NULL),
    ('tumakuru',         'Tumakuru',         'ತುಮಕೂರು',             'bengaluru',  'Tumakuru', NULL),
    ('udupi',            'Udupi',            'ಉಡುಪಿ',               'mysuru',     'Udupi', NULL),
    ('uttara-kannada',   'Uttara Kannada',   'ಉತ್ತರ ಕನ್ನಡ',          'belagavi',   'Karwar', NULL),
    ('vijayanagara',     'Vijayanagara',     'ವಿಜಯನಗರ',             'kalaburagi', 'Hosapete', 'Formed from Ballari district in 2021.'),
    ('vijayapura',       'Vijayapura',       'ವಿಜಯಪುರ',             'belagavi',   'Vijayapura', NULL),
    ('yadgir',           'Yadgir',           'ಯಾದಗಿರಿ',             'kalaburagi', 'Yadgir', NULL);

INSERT INTO era (id, name, start_year, end_year, description, sort_order) VALUES
    ('prehistoric',    'Prehistoric',             NULL, -300, 'Stone age and megalithic settlements, before written records.', 0),
    ('ancient',        'Ancient',                 -300,  540, 'Mauryan edicts, Satavahana trade towns and the first Kannada kingdoms.', 1),
    ('early-medieval', 'Early medieval',           540,  973, 'Badami Chalukya and Rashtrakuta rock-cut and structural temples.', 2),
    ('medieval',       'Medieval',                 973, 1336, 'Kalyani Chalukya and Hoysala temples in soapstone.', 3),
    ('vijayanagara',   'Vijayanagara and sultanates', 1336, 1565, 'The Vijayanagara capital at Hampi and the Deccan sultanates in the north.', 4),
    ('early-modern',   'Nayakas and Mysore',      1565, 1799, 'Nayaka kingdoms, Adil Shahi Bijapur and the rise of Mysore.', 5),
    ('colonial',       'Colonial',                1799, 1947, 'Wadiyar Mysore under British paramountcy, and British-era buildings.', 6),
    ('modern',         'Since independence',      1947, NULL, 'Buildings and institutions of the present state.', 7);

INSERT INTO place_category (id, name, plural, sort_order) VALUES
    ('temple',              'Temple',              'Temples', 0),
    ('temple-complex',      'Temple complex',      'Temple complexes', 1),
    ('cave-temple',         'Cave temple',         'Cave temples', 2),
    ('basadi',              'Basadi',              'Jain basadis', 3),
    ('monolith',            'Monolith',            'Monoliths', 4),
    ('fort',                'Fort',                'Forts', 5),
    ('hill-fort',           'Hill fort',           'Hill forts', 6),
    ('palace',              'Palace',              'Palaces', 7),
    ('tomb',                'Tomb',                'Tombs', 8),
    ('mosque',              'Mosque',              'Mosques', 9),
    ('dargah',              'Dargah',              'Dargahs', 10),
    ('madrasa',             'Madrasa',             'Madrasas', 11),
    ('church',              'Church',              'Churches', 12),
    ('gurudwara',           'Gurudwara',           'Gurudwaras', 13),
    ('monastery',           'Monastery',           'Monasteries', 14),
    ('matha',               'Matha',               'Mathas', 15),
    ('shrine',              'Shrine',              'Shrines', 16),
    ('pilgrimage-site',     'Pilgrimage site',     'Pilgrimage sites', 17),
    ('hill',                'Hill',                'Hills', 18),
    ('archaeological-site', 'Archaeological site', 'Archaeological sites', 19),
    ('geological-monument', 'Geological monument', 'Geological monuments', 20),
    ('monument',            'Monument',            'Monuments', 21),
    ('garden',              'Garden',              'Gardens', 22);

INSERT INTO dynasty (id, name, name_kn, start_year, end_year, period_label, capital, summary, source_url, era_id) VALUES
    ('maurya',            'Maurya Empire',          'ಮೌರ್ಯ',            -322, -185, 'c. 322–185 BCE', 'Pataliputra', 'North Indian empire whose emperor Ashoka left rock edicts in the north and centre of present Karnataka.', 'https://en.wikipedia.org/wiki/Maurya_Empire', 'ancient'),
    ('satavahana',        'Satavahana dynasty',     'ಶಾತವಾಹನ',          NULL, NULL, 'c. 1st century BCE – 3rd century CE', NULL, 'Deccan dynasty whose rule saw Buddhist stupas and trading towns along the Krishna and Bhima rivers.', 'https://en.wikipedia.org/wiki/Satavahana_dynasty', 'ancient'),
    ('kadamba',           'Kadamba dynasty',        'ಕದಂಬ',             345, 540, '345–540', 'Banavasi', 'The first native dynasty to use Kannada in administration, ruling from Banavasi.', 'https://en.wikipedia.org/wiki/Kadamba_dynasty', 'ancient'),
    ('western-ganga',     'Western Ganga dynasty',  'ಪಶ್ಚಿಮ ಗಂಗ',        350, 1000, 'c. 350–1000', 'Talakadu', 'Southern Karnataka dynasty, patrons of Jainism, remembered for the Gommateshwara monolith.', 'https://en.wikipedia.org/wiki/Western_Ganga_dynasty', 'ancient'),
    ('badami-chalukya',   'Chalukyas of Badami',    'ಬಾದಾಮಿ ಚಾಲುಕ್ಯ',     543, 753, '543–753', 'Badami', 'Rulers from Badami whose temples at Aihole, Badami and Pattadakal mark the start of Karnataka temple architecture.', 'https://en.wikipedia.org/wiki/Chalukya_dynasty', 'early-medieval'),
    ('rashtrakuta',       'Rashtrakuta dynasty',    'ರಾಷ್ಟ್ರಕೂಟ',        753, 982, '753–982', 'Manyakheta', 'Successors of the Badami Chalukyas, ruling a large part of the Deccan from Manyakheta.', 'https://en.wikipedia.org/wiki/Rashtrakuta_dynasty', 'early-medieval'),
    ('nolamba',           'Nolamba dynasty',        'ನೊಳಂಬ',            NULL, NULL, 'c. 8th–11th century', 'Hemavati', 'Feudatory dynasty of the south-east, builders of temples at Avani and nearby.', 'https://en.wikipedia.org/wiki/Nolamba', 'early-medieval'),
    ('alupa',             'Alupa dynasty',          'ಆಳುಪ',             NULL, NULL, 'c. 2nd – 15th century', 'Mangaluru, Barkur', 'Coastal dynasty of Tulu Nadu, ruling from Mangaluru and Barkur.', 'https://en.wikipedia.org/wiki/Alupas', 'early-medieval'),
    ('kalyani-chalukya',  'Chalukyas of Kalyani',   'ಕಲ್ಯಾಣಿ ಚಾಲುಕ್ಯ',    973, 1189, '973–1189', 'Kalyani', 'Also called the Western Chalukyas; their ornate temples are spread across the Tungabhadra region.', 'https://en.wikipedia.org/wiki/Western_Chalukya_Empire', 'medieval'),
    ('kadambas-of-hangal','Kadambas of Hangal',     'ಹಾನಗಲ್ ಕದಂಬ',       NULL, NULL, 'c. 10th–13th century', 'Hangal', 'A branch of the Kadambas, ruling around Hangal as feudatories of the Kalyani Chalukyas.', 'https://en.wikipedia.org/wiki/Kadambas_of_Hangal', 'medieval'),
    ('ratta',             'Ratta dynasty',          'ರಟ್ಟ',              875, 1230, 'c. 875–1230', 'Saundatti, Belagavi', 'Feudatory dynasty of the Belagavi region.', 'https://en.wikipedia.org/wiki/Ratta_dynasty', 'medieval'),
    ('chola',             'Chola dynasty',          'ಚೋಳ',               NULL, NULL, 'In Karnataka c. 1000–1116', 'Thanjavur', 'Tamil empire that held southern Karnataka for about a century.', 'https://en.wikipedia.org/wiki/Chola_dynasty', 'medieval'),
    ('santara',           'Santara dynasty',        'ಸಾಂತರ',             NULL, NULL, 'c. 8th–16th century', 'Humcha, Karkala', 'Jain dynasty of the Malnad and coast, ruling from Humcha and later Karkala.', 'https://en.wikipedia.org/wiki/Santara_dynasty', 'medieval'),
    ('hoysala',           'Hoysala Empire',         'ಹೊಯ್ಸಳ',            1026, 1343, '1026–1343', 'Belur, Halebidu', 'Builders of the soapstone temples of Belur, Halebidu and Somanathapura.', 'https://en.wikipedia.org/wiki/Hoysala_Empire', 'medieval'),
    ('seuna-yadava',      'Seuna (Yadava) dynasty', 'ಸೇವುಣ',             1187, 1317, '1187–1317', 'Devagiri', 'Deccan dynasty that held parts of northern Karnataka.', 'https://en.wikipedia.org/wiki/Seuna_(Yadava)_dynasty', 'medieval'),
    ('kakatiya',          'Kakatiya dynasty',       'ಕಾಕತೀಯ',           1163, 1323, '1163–1323', 'Warangal', 'Telugu dynasty whose territory reached the Raichur doab.', 'https://en.wikipedia.org/wiki/Kakatiya_dynasty', 'medieval'),
    ('vijayanagara',      'Vijayanagara Empire',    'ವಿಜಯನಗರ',          1336, 1646, '1336–1646', 'Hampi (Vijayanagara)', 'South Indian empire ruled from Hampi until the battle of Talikota in 1565.', 'https://en.wikipedia.org/wiki/Vijayanagara_Empire', 'vijayanagara'),
    ('bahmani',           'Bahmani Sultanate',      'ಬಹಮನಿ',            1347, 1527, '1347–1527', 'Gulbarga, later Bidar', 'Deccan sultanate ruled first from Gulbarga and then from Bidar.', 'https://en.wikipedia.org/wiki/Bahmani_Sultanate', 'vijayanagara'),
    ('barid-shahi',       'Barid Shahi dynasty',    'ಬರೀದ್ ಶಾಹಿ',        1489, 1619, '1489–1619', 'Bidar', 'Successor state of the Bahmanis at Bidar.', 'https://en.wikipedia.org/wiki/Barid_Shahi_dynasty', 'vijayanagara'),
    ('adil-shahi',        'Adil Shahi dynasty',     'ಆದಿಲ್ ಶಾಹಿ',         1490, 1686, '1490–1686', 'Bijapur', 'Sultans of Bijapur, builders of the Gol Gumbaz and Ibrahim Rauza.', 'https://en.wikipedia.org/wiki/Adil_Shahi_dynasty', 'early-modern'),
    ('keladi-nayaka',     'Keladi Nayakas',         'ಕೆಳದಿ ನಾಯಕ',        1499, 1763, '1499–1763', 'Keladi, Ikkeri, Bidanur', 'Malnad kingdom that grew out of the Vijayanagara Empire.', 'https://en.wikipedia.org/wiki/Keladi_Nayaka', 'early-modern'),
    ('chitradurga-nayaka','Nayakas of Chitradurga', 'ಚಿತ್ರದುರ್ಗ ನಾಯಕ',     1588, 1779, '1588–1779', 'Chitradurga', 'Chiefs who built up the stone fort of Chitradurga.', 'https://en.wikipedia.org/wiki/Nayakas_of_Chitradurga', 'early-modern'),
    ('kempe-gowda',       'Yelahanka Nadaprabhus',  'ಯಲಹಂಕ ನಾಡಪ್ರಭು',     NULL, NULL, '16th–17th century', 'Bengaluru, Magadi', 'Chiefs under Vijayanagara; Kempe Gowda I founded Bengaluru in 1537.', 'https://en.wikipedia.org/wiki/Kempe_Gowda_I', 'early-modern'),
    ('mysore',            'Kingdom of Mysore',      'ಮೈಸೂರು ಸಂಸ್ಥಾನ',     1399, 1950, '1399–1950', 'Mysuru, Srirangapatna', 'Kingdom of the Wadiyars, ruled by Hyder Ali and Tipu Sultan from 1761 to 1799.', 'https://en.wikipedia.org/wiki/Kingdom_of_Mysore', 'early-modern'),
    ('haleri',            'Haleri dynasty',         'ಹಾಲೇರಿ',            1600, 1834, 'c. 1600–1834', 'Madikeri', 'Rajas of Kodagu, ruling from Madikeri until annexation by the British.', 'https://en.wikipedia.org/wiki/Haleri_dynasty', 'early-modern'),
    ('maratha',           'Maratha Empire',         'ಮರಾಠ',             1674, 1818, '1674–1818', 'Raigad, Satara, Pune', 'Held forts in the north-west of present Karnataka.', 'https://en.wikipedia.org/wiki/Maratha_Empire', 'early-modern'),
    ('kittur',            'Kittur Desais',          'ಕಿತ್ತೂರು ದೇಸಾಯಿ',     NULL, NULL, '16th century – 1824', 'Kittur', 'Rulers of Kittur, remembered for Rani Chennamma''s revolt of 1824.', 'https://en.wikipedia.org/wiki/Kittur_Chennamma', 'early-modern'),
    ('british',           'British Raj',            'ಬ್ರಿಟಿಷ್ ಆಡಳಿತ',      1858, 1947, '1858–1947', NULL, 'British rule, directly in some districts and through the Mysore state in others.', 'https://en.wikipedia.org/wiki/British_Raj', 'colonial');

-- Pilot places move to the new lookups.
UPDATE place p SET district_id = d.id FROM district d WHERE d.name = p.district;
UPDATE place SET category_id = CASE type
        WHEN 'Palace' THEN 'palace' WHEN 'Fort' THEN 'fort' WHEN 'Hill' THEN 'hill' ELSE 'monument' END;
UPDATE place SET wikipedia_url = s.url
    FROM place_source s WHERE s.place_id = place.id AND s.position = 0 AND s.url LIKE 'https://en.wikipedia.org/%';

ALTER TABLE place ALTER COLUMN district_id SET NOT NULL;
ALTER TABLE place ALTER COLUMN category_id SET NOT NULL;
-- The names now live in the lookup tables.
ALTER TABLE place DROP COLUMN district, DROP COLUMN district_kn, DROP COLUMN type;

-- ---------------------------------------------------------------------------
-- Search and browsing indexes
-- ---------------------------------------------------------------------------

-- English words are stemmed; Kannada names are matched as written.
ALTER TABLE place ADD COLUMN search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(name_kn, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(town, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(summary, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(architecture, '')), 'D')
) STORED;

CREATE INDEX place_search_idx     ON place USING GIN (search_vector);
CREATE INDEX place_district_idx   ON place (district_id, sort_order, name);
CREATE INDEX place_category_idx   ON place (category_id, name);
CREATE INDEX place_era_idx        ON place (era_id, built_from);
CREATE INDEX place_built_idx      ON place (built_from) WHERE built_from IS NOT NULL;
CREATE INDEX place_unesco_idx     ON place (id) WHERE unesco;
CREATE INDEX place_featured_idx   ON place (sort_order) WHERE featured;
CREATE INDEX place_lower_name_idx ON place (lower(name) varchar_pattern_ops);
-- A bounding box on these narrows "nearby" searches before exact distances are worked out.
CREATE INDEX place_position_idx   ON place (latitude, longitude);

-- Keeps updated_at honest whatever writes the row.
CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;
CREATE TRIGGER place_touch BEFORE UPDATE ON place FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------------------------------------------------------------------------
-- Read model: one row per place with display names, for listing pages and exports.
-- ---------------------------------------------------------------------------

CREATE VIEW place_listing WITH (security_invoker = true) AS
SELECT p.id, p.name, p.name_kn, p.summary, p.latitude, p.longitude, p.unesco, p.protection,
       p.built_from, p.period_label, p.sort_order, p.featured,
       c.id AS category_id, c.name AS category_name,
       d.id AS district_id, d.name AS district_name, d.name_kn AS district_name_kn,
       e.id AS era_id, e.name AS era_name,
       (SELECT string_agg(dy.name, '; ' ORDER BY pd.position)
          FROM place_dynasty pd JOIN dynasty dy ON dy.id = pd.dynasty_id
         WHERE pd.place_id = p.id) AS dynasties,
       (p.visit_date IS NOT NULL) AS team_visited
  FROM place p
  JOIN district d ON d.id = p.district_id
  JOIN place_category c ON c.id = p.category_id
  LEFT JOIN era e ON e.id = p.era_id;

ALTER TABLE division       ENABLE ROW LEVEL SECURITY;
ALTER TABLE district       ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE era            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dynasty        ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_dynasty  ENABLE ROW LEVEL SECURITY;
