"""
Backend Flask pour le Dashboard Data Warehouse - Librairie
Connexion réelle à PostgreSQL via psycopg2
"""

from flask import Flask, jsonify, render_template
import psycopg2
import psycopg2.extras

app = Flask(__name__)

# --- Configuration de la connexion PostgreSQL ---
DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "database": "dw_librairie",
    "user": "postgres",
    "password": "0000"
}


def get_connection():
    """Ouvre et retourne une connexion PostgreSQL."""
    return psycopg2.connect(**DB_CONFIG)


def query(sql, params=None):
    """Exécute une requête SELECT et retourne les résultats sous forme de liste de dicts."""
    conn = get_connection()
    try:
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute(sql, params)
        rows = cur.fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


# ─────────────────────────────────────────────
#  Page principale
# ─────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


# ─────────────────────────────────────────────
#  API — KPIs
# ─────────────────────────────────────────────

@app.route("/api/kpis")
def api_kpis():
    """Retourne les indicateurs clés : CA total, unités vendues, nb livres distincts, nb villes."""
    rows = query("""
        SELECT
            ROUND(SUM(f.chiffre_affaires)::numeric, 2)  AS ca_total,
            SUM(f.quantite)                              AS unites_vendues,
            COUNT(DISTINCT f.id_livre)                  AS nb_livres,
            COUNT(DISTINCT c.ville)                     AS nb_villes
        FROM FAIT_VENTES f
        JOIN DIM_CLIENT c ON f.id_client = c.id_client
    """)
    return jsonify(rows[0] if rows else {})


# ─────────────────────────────────────────────
#  API — Analyses décisionnelles
# ─────────────────────────────────────────────

@app.route("/api/ca-par-livre")
def api_ca_par_livre():
    """CA total par livre (JOIN FAIT_VENTES + DIM_LIVRE)."""
    rows = query("""
        SELECT
            l.titre,
            l.auteur,
            l.genre,
            ROUND(SUM(f.chiffre_affaires)::numeric, 2) AS ca_total,
            SUM(f.quantite)                             AS unites_vendues
        FROM FAIT_VENTES f
        JOIN DIM_LIVRE l ON f.id_livre = l.id_livre
        GROUP BY l.titre, l.auteur, l.genre
        ORDER BY ca_total DESC
    """)
    return jsonify(rows)


@app.route("/api/ca-par-ville")
def api_ca_par_ville():
    """CA total par ville client (JOIN FAIT_VENTES + DIM_CLIENT)."""
    rows = query("""
        SELECT
            c.ville,
            ROUND(SUM(f.chiffre_affaires)::numeric, 2) AS ca_total,
            SUM(f.quantite)                             AS unites_vendues,
            COUNT(DISTINCT f.id_client)                 AS nb_clients
        FROM FAIT_VENTES f
        JOIN DIM_CLIENT c ON f.id_client = c.id_client
        GROUP BY c.ville
        ORDER BY ca_total DESC
    """)
    return jsonify(rows)


@app.route("/api/ca-par-trim")
def api_ca_par_trim():
    """CA par trimestre (JOIN FAIT_VENTES + DIM_TEMPS)."""
    rows = query("""
        SELECT
            t.annee,
            t.trimestre,
            ROUND(SUM(f.chiffre_affaires)::numeric, 2) AS ca_total,
            SUM(f.quantite)                             AS unites_vendues
        FROM FAIT_VENTES f
        JOIN DIM_TEMPS t ON f.id_temps = t.id_temps
        GROUP BY t.annee, t.trimestre
        ORDER BY t.annee, t.trimestre
    """)
    return jsonify(rows)


@app.route("/api/top-clients")
def api_top_clients():
    """Top clients par chiffre d'affaires."""
    rows = query("""
        SELECT
            c.nom,
            c.ville,
            ROUND(SUM(f.chiffre_affaires)::numeric, 2) AS ca_total,
            SUM(f.quantite)                             AS unites_achetees,
            COUNT(f.id_vente)                           AS nb_achats
        FROM FAIT_VENTES f
        JOIN DIM_CLIENT c ON f.id_client = c.id_client
        GROUP BY c.nom, c.ville
        ORDER BY ca_total DESC
    """)
    return jsonify(rows)


# ─────────────────────────────────────────────
#  API — Tables du Data Warehouse
# ─────────────────────────────────────────────

@app.route("/api/staging")
def api_staging():
    """Contenu complet de STAGING_VENTES."""
    return jsonify(query("SELECT * FROM STAGING_VENTES ORDER BY entity_id"))


@app.route("/api/dim-livre")
def api_dim_livre():
    """Contenu de DIM_LIVRE."""
    return jsonify(query("SELECT * FROM DIM_LIVRE ORDER BY id_livre"))


@app.route("/api/dim-client")
def api_dim_client():
    """Contenu de DIM_CLIENT."""
    return jsonify(query("SELECT * FROM DIM_CLIENT ORDER BY id_client"))


@app.route("/api/dim-temps")
def api_dim_temps():
    """Contenu de DIM_TEMPS."""
    return jsonify(query("SELECT * FROM DIM_TEMPS ORDER BY id_temps"))


@app.route("/api/faits")
def api_faits():
    """FAIT_VENTES enrichi avec les libellés des dimensions."""
    rows = query("""
        SELECT
            f.id_vente,
            l.titre                                     AS livre,
            c.nom                                       AS client,
            c.ville,
            t.jour, t.mois, t.annee, t.trimestre,
            f.quantite,
            f.prix_unitaire,
            ROUND(f.chiffre_affaires::numeric, 2)       AS chiffre_affaires
        FROM FAIT_VENTES f
        JOIN DIM_LIVRE  l ON f.id_livre  = l.id_livre
        JOIN DIM_CLIENT c ON f.id_client = c.id_client
        JOIN DIM_TEMPS  t ON f.id_temps  = t.id_temps
        ORDER BY f.id_vente
    """)
    return jsonify(rows)


# ─────────────────────────────────────────────
#  Lancement
# ─────────────────────────────────────────────

if __name__ == "__main__":
    print("=== Dashboard DW Librairie ===")
    print("Accès : http://localhost:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)
