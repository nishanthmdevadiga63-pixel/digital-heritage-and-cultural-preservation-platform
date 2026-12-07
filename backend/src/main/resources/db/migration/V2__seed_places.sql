-- Starting content for the four pilot places. Later edits go through the admin API.
-- Sources and photo licences are stored with each place.

INSERT INTO place (id, name, name_kn, type, district, district_kn, district_conflict, summary, architecture, environment, latitude, longitude, visit_hours, visit_verified, visit_note, visit_date, visit_time, visit_latitude, visit_longitude, visit_photo, sort_order) VALUES
    ('mysore-palace', 'Mysore Palace', 'ಮೈಸೂರು ಅರಮನೆ', 'Palace', 'Mysuru', 'ಮೈಸೂರು', NULL, 'Royal residence of the Wadiyar dynasty and seat of the Kingdom of Mysore, rebuilt between 1897 and 1912.', 'Indo-Saracenic design attributed to Henry Irwin, built chiefly of granite, with a five-storey central tower under a gilded dome.', NULL, 12.30389, 76.65444, 'Commonly listed as 10:00 AM to 5:30 PM daily', FALSE, 'Ticket prices differ between sources, so confirm them at the counter.', NULL, NULL, NULL, NULL, NULL, 0);
INSERT INTO history_entry (place_id, position, period, description) VALUES
    ('mysore-palace', 0, '14th century', 'The land was recorded as the site of a small fort.'),
    ('mysore-palace', 1, '1638', 'The first recorded mention of a palace on this site.'),
    ('mysore-palace', 2, '1897', 'The present building was commissioned after a fire destroyed the earlier palace.'),
    ('mysore-palace', 3, '1912', 'Construction of the present palace was completed.'),
    ('mysore-palace', 4, '1998', 'The Karnataka government passed an Act to acquire the palace. The Act was challenged in court and the dispute continues.');
INSERT INTO culture_note (place_id, position, description) VALUES
    ('mysore-palace', 0, 'The Mysore Dasara festival has been held on the palace grounds every year since the early 19th century, ending with an elephant procession on Vijayadashami.'),
    ('mysore-palace', 1, 'The name Amba Vilas refers to the goddess Durga, who in local legend defeated the demon Mahishasura on the nearby Chamundi Hills.');
INSERT INTO place_image (place_id, position, file, author, licence, licence_url, source_url) VALUES
    ('mysore-palace', 0, 'mysore-palace-1.jpg', 'Whistleraja', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mysore_Palace_-_Amba_Vilas_Palace.jpg'),
    ('mysore-palace', 1, 'mysore-palace-2.jpg', 'Pavanaja', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Mysore_Palace_WLM_2022_India_18.jpg');
INSERT INTO place_source (place_id, position, title, url, licence, accessed) VALUES
    ('mysore-palace', 0, 'Wikipedia: Mysore Palace', 'https://en.wikipedia.org/wiki/Mysore_Palace', 'CC BY-SA 4.0', '2026-11-28');

INSERT INTO place (id, name, name_kn, type, district, district_kn, district_conflict, summary, architecture, environment, latitude, longitude, visit_hours, visit_verified, visit_note, visit_date, visit_time, visit_latitude, visit_longitude, visit_photo, sort_order) VALUES
    ('srirangapatna-fort', 'Srirangapatna Fort', 'ಶ್ರೀರಂಗಪಟ್ಟಣ ಕೋಟೆ', 'Fort', 'Mandya', 'ಮಂಡ್ಯ', NULL, 'River fort of the historical capital of the Kingdom of Mysore, strengthened under Haider Ali and Tipu Sultan.', 'The Kaveri river protects the fort. It has seven outlets and two dungeons, and holds the Ranganathaswamy Temple and the Juma Masjid.', NULL, 12.425, 76.676, NULL, FALSE, 'Opening hours not yet sourced.', '2026-11-14', '16:20', 12.419168, 76.693897, 'team-srirangapatna.jpg', 1);
INSERT INTO history_entry (place_id, position, period, description) VALUES
    ('srirangapatna-fort', 0, '1454', 'The fort is believed to have been built by Timmanna Nayaka under the Vijayanagara Empire.'),
    ('srirangapatna-fort', 1, '1495', 'The Wodeyars overpowered the Vijayanagara rulers. The Wodeyars later made the fort the seat of their rule.'),
    ('srirangapatna-fort', 2, '1782', 'Tipu Sultan took control and added fortifications.'),
    ('srirangapatna-fort', 3, '1799', 'British East India Company forces took the fort on 4 May.');
INSERT INTO culture_note (place_id, position, description) VALUES
    ('srirangapatna-fort', 0, 'The Ranganathaswamy Temple stands in the open ground on the western side of the fort.'),
    ('srirangapatna-fort', 1, 'The Juma Masjid, built by Tipu Sultan in Indo-Islamic style, is one of the major mosques inside the fort.'),
    ('srirangapatna-fort', 2, 'Several structures here, including the dungeons, the Juma Masjid and the temple, are protected monuments under the Archaeological Survey of India.');
INSERT INTO place_image (place_id, position, file, author, licence, licence_url, source_url) VALUES
    ('srirangapatna-fort', 0, 'srirangapatna-fort-1.jpg', 'ChinyaSuhail', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Delhi_Gate,_Srirangapatna.jpg'),
    ('srirangapatna-fort', 1, 'srirangapatna-fort-2.jpg', 'Chitra sivakumar', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:Srirangapatnam_Fort_5.JPG');
INSERT INTO place_source (place_id, position, title, url, licence, accessed) VALUES
    ('srirangapatna-fort', 0, 'Wikipedia: Tipu Sultan Fort', 'https://en.wikipedia.org/wiki/Tipu_Sultan_Fort', 'CC BY-SA 4.0', '2026-11-28');

INSERT INTO place (id, name, name_kn, type, district, district_kn, district_conflict, summary, architecture, environment, latitude, longitude, visit_hours, visit_verified, visit_note, visit_date, visit_time, visit_latitude, visit_longitude, visit_photo, sort_order) VALUES
    ('chamundi-betta', 'Chamundi Betta', 'ಚಾಮುಂಡಿ ಬೆಟ್ಟ', 'Hill temple', 'Mysuru', 'ಮೈಸೂರು', NULL, 'Sacred hill above Mysuru, crowned by the Chamundeshwari Temple and reached by a stone stairway of over a thousand steps.', 'A quadrangular temple with a tall gopura. A monolithic black granite Nandi stands about halfway up the hill.', 'The hill is a reserve forest with recorded bird, butterfly and mammal life. Plastic waste and visitor pressure are reported concerns.', 12.273, 76.67, 'Published timings differ between sources', FALSE, 'Confirm with the temple before visiting.', '2026-11-14', '09:15', 12.272474, 76.670611, 'team-chamundi.jpg', 2);
INSERT INTO history_entry (place_id, position, period, description) VALUES
    ('chamundi-betta', 0, '1659', 'Dodda Devaraja Wodeyar built the stone stairway of more than a thousand steps to the summit.'),
    ('chamundi-betta', 1, '1827', 'The Chamundeshwari Temple was renovated in the time of Krishnaraja Wodeyar III.'),
    ('chamundi-betta', 2, '2011', 'Fifty hectares of the hills were declared a divine forest (Daivivana) to strengthen conservation.');
INSERT INTO culture_note (place_id, position, description) VALUES
    ('chamundi-betta', 0, 'In legend, the goddess Chamundeshwari killed the demon Mahishasura. The old name of Mysuru, Mahishooru, comes from this story.'),
    ('chamundi-betta', 1, 'The Mahabaleshvara Temple on the hill is older than the Chamundeshwari Temple and remains a place of pilgrimage.'),
    ('chamundi-betta', 2, 'During the Dasara procession, an idol of Chamundeshwari is carried in the golden howdah.');
INSERT INTO place_image (place_id, position, file, author, licence, licence_url, source_url) VALUES
    ('chamundi-betta', 0, 'chamundi-betta-1.jpg', 'Arun Mohan', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Chamundeshwari_Temple,_Mysuru,_Karnataka,_India_Temple.jpg'),
    ('chamundi-betta', 1, 'chamundi-betta-2.jpg', 'Sanjay Acharya', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:Chamundeshwari_Temple.jpg');
INSERT INTO place_source (place_id, position, title, url, licence, accessed) VALUES
    ('chamundi-betta', 0, 'Wikipedia: Chamundi Hills', 'https://en.wikipedia.org/wiki/Chamundi_Hills', 'CC BY-SA 4.0', '2026-11-28');

INSERT INTO place (id, name, name_kn, type, district, district_kn, district_conflict, summary, architecture, environment, latitude, longitude, visit_hours, visit_verified, visit_note, visit_date, visit_time, visit_latitude, visit_longitude, visit_photo, sort_order) VALUES
    ('shivagange-betta', 'Shivagange Betta', 'ಶಿವಗಂಗೆ ಬೆಟ್ಟ', 'Hill', 'Bengaluru Rural', 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ', 'Wikipedia gives Bengaluru Rural; the team''s GPS stamp and presentation give Tumakuru.', 'A pilgrimage hill shaped like a shivalinga, with cave temples, hilltop shrines and old fortifications.', 'Gavi Gangadhareshwara cave temple, pillared mantapas with yali carvings and a Nandi on a rock near the summit.', 'The river Kumudvathi rises in these hills. It has dwindled, and efforts to revive it are reported.', 13.1697, 77.22265, NULL, FALSE, 'Sources disagree on timings and fee. The climb is steep near the top.', '2026-11-07', '09:21', 13.169243, 77.222937, 'team-shivagange.jpg', 3);
INSERT INTO history_entry (place_id, position, period, description) VALUES
    ('shivagange-betta', 0, 'Before the 12th century', 'The hill was an important Jain site, according to inscriptions and local tradition.'),
    ('shivagange-betta', 1, '1131', 'Hoysala queen Shantala Devi is believed to have undertaken the Jain rite of Sallekhana here.'),
    ('shivagange-betta', 2, '16th century', 'Shivappa Nayaka fortified the hill. Magadi Kempegowda later improved the fortifications, which now lie in ruins.');
INSERT INTO culture_note (place_id, position, description) VALUES
    ('shivagange-betta', 0, 'The hill is called Dakshina Kashi, the Kashi of the South, and the climb is treated as a pilgrimage.'),
    ('shivagange-betta', 1, 'A month-long cattle fair is held around January, during Sankranti.'),
    ('shivagange-betta', 2, 'Devotees believe that ghee offered to the Shivalinga in the Gavi Gangadhareshwara temple turns into butter.');
INSERT INTO place_image (place_id, position, file, author, licence, licence_url, source_url) VALUES
    ('shivagange-betta', 0, 'shivagange-betta-1.jpg', 'Manjeshpv', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0', 'https://commons.wikimedia.org/wiki/File:Shivagange_From_Foot_Hills.JPG'),
    ('shivagange-betta', 1, 'shivagange-betta-2.jpg', 'Dineshkannambadi', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Open_mantapa_with_Yali_pillars_on_Shivagange_hill_beside_the_Gavi_Gangadhareshwara_temple.jpg');
INSERT INTO place_source (place_id, position, title, url, licence, accessed) VALUES
    ('shivagange-betta', 0, 'Wikipedia: Shivagange', 'https://en.wikipedia.org/wiki/Shivagange', 'CC BY-SA 4.0', '2026-11-28');

