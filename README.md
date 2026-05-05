# 📚 Dashboard Data Warehouse — Librairie

Projet M2 Informatique Décisionnelle · Dashboard web connecté à un Data Warehouse PostgreSQL (schéma en étoile).

![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python)
![Flask](https://img.shields.io/badge/Flask-3.1-green?logo=flask)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-blue?logo=postgresql)
![Chart.js](https://img.shields.io/badge/Chart.js-4.4-orange?logo=chartdotjs)

---

## Aperçu

| Page | Contenu |
|------|---------|
| **Tableau de bord** | KPIs (CA, unités, livres, villes) + 4 graphiques dynamiques |
| **Analyses** | CA par livre, par ville, par trimestre, top clients |
| **Tables du DW** | Affichage en temps réel de toutes les tables PostgreSQL |
| **Architecture ETL** | Pipeline BenETL + schéma en étoile interactif |

---

## Prérequis

- Python 3.10+
- PostgreSQL 18 (ou compatible)
- Git

---

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/<votre-username>/dw-librairie-dashboard.git
cd dw-librairie-dashboard
```

### 2. Créer et activer un environnement virtuel

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Installer les dépendances Python

```bash
pip install -r requirements.txt
```

### 4. Créer la base de données PostgreSQL

```bash
# Créer la base
psql -U postgres -c "CREATE DATABASE dw_librairie;"

# Charger le schéma et les données
psql -U postgres -d dw_librairie -f database/init.sql
```

> Le script `database/init.sql` crée toutes les tables et insère les données de démonstration.

### 5. Configurer la connexion (si nécessaire)

Ouvrir `app.py` et modifier la section `DB_CONFIG` si vos paramètres diffèrent :

```python
DB_CONFIG = {
    "host":     "localhost",
    "port":     5432,
    "database": "dw_librairie",
    "user":     "postgres",
    "password": "votre_mot_de_passe"
}
```

### 6. Lancer le serveur

```bash
python app.py
```

Ouvrir **http://localhost:5000** dans votre navigateur.

---

## Structure du projet

```
dw-librairie-dashboard/
├── app.py                  # Serveur Flask + API REST
├── requirements.txt        # Dépendances Python
├── database/
│   └── init.sql            # Script SQL (schéma + données)
├── templates/
│   └── index.html          # Frontend (4 pages)
└── static/
    ├── style.css           # Thème sombre
    └── app.js              # Logique frontend + Chart.js
```

---

## API REST

| Endpoint | Description |
|----------|-------------|
| `GET /api/kpis` | CA total, unités vendues, nb livres, nb villes |
| `GET /api/ca-par-livre` | CA par livre (JOIN FAIT_VENTES + DIM_LIVRE) |
| `GET /api/ca-par-ville` | CA par ville (JOIN FAIT_VENTES + DIM_CLIENT) |
| `GET /api/ca-par-trim` | CA par trimestre (JOIN FAIT_VENTES + DIM_TEMPS) |
| `GET /api/top-clients` | Classement des clients |
| `GET /api/staging` | Contenu STAGING_VENTES |
| `GET /api/dim-livre` | Contenu DIM_LIVRE |
| `GET /api/dim-client` | Contenu DIM_CLIENT |
| `GET /api/dim-temps` | Contenu DIM_TEMPS |
| `GET /api/faits` | FAIT_VENTES avec JOINs |

---

## Schéma en étoile

```
              DIM_TEMPS
                  │
DIM_LIVRE ── FAIT_VENTES ── DIM_CLIENT
```

**FAIT_VENTES** contient les clés étrangères vers les 3 dimensions et les mesures :
`quantite`, `prix_unitaire`, `chiffre_affaires`.

---

## Stack technique

| Couche | Technologie |
|--------|-------------|
| ETL | BenETL (Java + JDBC) |
| Base de données | PostgreSQL 18 |
| Backend | Python 3 · Flask · psycopg2 |
| Frontend | HTML5 · CSS3 · JavaScript · Chart.js 4 |

---

## Auteur

Projet M2 Informatique Décisionnelle — Data Warehouse
