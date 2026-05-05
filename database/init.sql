-- ============================================================
--  Script d'initialisation — Data Warehouse Librairie
--  M2 Informatique Décisionnelle
--
--  Usage :
--    1. Créer la base :   CREATE DATABASE dw_librairie;
--    2. Se connecter :    \c dw_librairie
--    3. Exécuter :        \i init.sql
--
--  Ou en une commande depuis le terminal :
--    psql -U postgres -c "CREATE DATABASE dw_librairie;"
--    psql -U postgres -d dw_librairie -f init.sql
-- ============================================================

-- ─────────────────────────────────────────────────────────────
--  NETTOYAGE (si re-exécution)
-- ─────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS FAIT_VENTES    CASCADE;
DROP TABLE IF EXISTS DIM_TEMPS      CASCADE;
DROP TABLE IF EXISTS DIM_LIVRE      CASCADE;
DROP TABLE IF EXISTS DIM_CLIENT     CASCADE;
DROP TABLE IF EXISTS STAGING_VENTES CASCADE;


-- ─────────────────────────────────────────────────────────────
--  ZONE DE STAGING
-- ─────────────────────────────────────────────────────────────
CREATE TABLE STAGING_VENTES (
    entity_id     SERIAL PRIMARY KEY,
    date          DATE,
    titre         VARCHAR(200),
    auteur        VARCHAR(150),
    genre         VARCHAR(100),
    nom_client    VARCHAR(150),
    ville         VARCHAR(100),
    quantite      INTEGER,
    prix_unitaire NUMERIC(10, 2)
);


-- ─────────────────────────────────────────────────────────────
--  DIMENSIONS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE DIM_LIVRE (
    id_livre SERIAL PRIMARY KEY,
    titre    VARCHAR(200) NOT NULL,
    genre    VARCHAR(100),
    auteur   VARCHAR(150)
);

CREATE TABLE DIM_CLIENT (
    id_client SERIAL PRIMARY KEY,
    nom       VARCHAR(150) NOT NULL,
    ville     VARCHAR(100)
);

CREATE TABLE DIM_TEMPS (
    id_temps  SERIAL PRIMARY KEY,
    jour      INTEGER,
    mois      INTEGER,
    annee     INTEGER,
    trimestre INTEGER
);


-- ─────────────────────────────────────────────────────────────
--  TABLE DE FAITS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE FAIT_VENTES (
    id_vente         SERIAL PRIMARY KEY,
    id_temps         INTEGER REFERENCES DIM_TEMPS(id_temps),
    id_livre         INTEGER REFERENCES DIM_LIVRE(id_livre),
    id_client        INTEGER REFERENCES DIM_CLIENT(id_client),
    quantite         INTEGER,
    prix_unitaire    NUMERIC(10, 2),
    chiffre_affaires NUMERIC(10, 2)
);


-- ─────────────────────────────────────────────────────────────
--  DONNÉES — STAGING_VENTES (8 lignes)
-- ─────────────────────────────────────────────────────────────
INSERT INTO STAGING_VENTES (date, titre, auteur, genre, nom_client, ville, quantite, prix_unitaire) VALUES
    ('2024-01-15', 'Le Petit Prince',           'Antoine de Saint-Exupéry', 'Fiction',        'Alice Martin',   'Paris',     2, 12.50),
    ('2024-01-22', 'L''Étranger',               'Albert Camus',             'Roman',           'Bob Dupont',     'Lyon',      1, 15.00),
    ('2024-02-05', 'Les Misérables',            'Victor Hugo',              'Roman historique','Claire Leroy',   'Marseille', 3, 18.00),
    ('2024-02-14', 'Le Petit Prince',           'Antoine de Saint-Exupéry', 'Fiction',        'David Bernard',  'Paris',     1, 12.50),
    ('2024-03-01', 'Madame Bovary',             'Gustave Flaubert',         'Roman',           'Emma Leclerc',   'Bordeaux',  2, 14.00),
    ('2024-03-18', 'L''Étranger',               'Albert Camus',             'Roman',           'Alice Martin',   'Paris',     1, 15.00),
    ('2024-04-10', 'Les Misérables',            'Victor Hugo',              'Roman historique','François Simon',  'Lyon',      2, 18.00),
    ('2024-04-25', 'Madame Bovary',             'Gustave Flaubert',         'Roman',           'Bob Dupont',     'Lyon',      1, 14.00);


-- ─────────────────────────────────────────────────────────────
--  DONNÉES — DIMENSIONS
-- ─────────────────────────────────────────────────────────────
INSERT INTO DIM_LIVRE (titre, genre, auteur) VALUES
    ('Le Petit Prince',  'Fiction',        'Antoine de Saint-Exupéry'),
    ('L''Étranger',      'Roman',           'Albert Camus'),
    ('Les Misérables',   'Roman historique','Victor Hugo'),
    ('Madame Bovary',    'Roman',           'Gustave Flaubert');

INSERT INTO DIM_CLIENT (nom, ville) VALUES
    ('Alice Martin',   'Paris'),
    ('Bob Dupont',     'Lyon'),
    ('Claire Leroy',   'Marseille'),
    ('David Bernard',  'Paris'),
    ('Emma Leclerc',   'Bordeaux'),
    ('François Simon', 'Lyon');

INSERT INTO DIM_TEMPS (jour, mois, annee, trimestre) VALUES
    (15,  1, 2024, 1),
    (22,  1, 2024, 1),
    ( 5,  2, 2024, 1),
    (14,  2, 2024, 1),
    ( 1,  3, 2024, 1),
    (18,  3, 2024, 1),
    (10,  4, 2024, 2),
    (25,  4, 2024, 2);


-- ─────────────────────────────────────────────────────────────
--  DONNÉES — TABLE DE FAITS (quantite × prix_unitaire)
-- ─────────────────────────────────────────────────────────────
INSERT INTO FAIT_VENTES (id_temps, id_livre, id_client, quantite, prix_unitaire, chiffre_affaires) VALUES
    (1, 1, 1, 2, 12.50,  25.00),   -- Alice Martin   · Le Petit Prince   · janv.
    (2, 2, 2, 1, 15.00,  15.00),   -- Bob Dupont      · L'Étranger        · janv.
    (3, 3, 3, 3, 18.00,  54.00),   -- Claire Leroy    · Les Misérables    · févr.
    (4, 1, 4, 1, 12.50,  12.50),   -- David Bernard   · Le Petit Prince   · févr.
    (5, 4, 5, 2, 14.00,  28.00),   -- Emma Leclerc    · Madame Bovary     · mars
    (6, 2, 1, 1, 15.00,  15.00),   -- Alice Martin    · L'Étranger        · mars
    (7, 3, 6, 2, 18.00,  36.00),   -- François Simon  · Les Misérables    · avr.
    (8, 4, 2, 1, 14.00,  14.00);   -- Bob Dupont      · Madame Bovary     · avr.


-- ─────────────────────────────────────────────────────────────
--  VÉRIFICATION
-- ─────────────────────────────────────────────────────────────
SELECT 'STAGING_VENTES' AS table_name, COUNT(*) AS lignes FROM STAGING_VENTES
UNION ALL
SELECT 'DIM_LIVRE',   COUNT(*) FROM DIM_LIVRE
UNION ALL
SELECT 'DIM_CLIENT',  COUNT(*) FROM DIM_CLIENT
UNION ALL
SELECT 'DIM_TEMPS',   COUNT(*) FROM DIM_TEMPS
UNION ALL
SELECT 'FAIT_VENTES', COUNT(*) FROM FAIT_VENTES
ORDER BY table_name;
