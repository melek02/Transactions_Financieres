"""
Script pour supprimer toutes les données des tables Cassandra + users Django.

Lance depuis le dossier backend/ :
    cd /Users/macbook/Desktop/cassandra_workspace/Transactions_Financieres/backend
    source venv/bin/activate
    python clear_database.py
"""

import sys
import os

# Ajouter le dossier backend au path
backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, backend_dir)

# Ajouter le venv au path
venv_site_packages = os.path.join(
    backend_dir,
    'venv',
    'lib',
    'python3.13',
    'site-packages'
)
if os.path.exists(venv_site_packages):
    sys.path.insert(0, venv_site_packages)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

import django
django.setup()

# ✅ Updated imports (aligned with UML)
from api.models import Users, Accounts, Transactions
from django.contrib.auth.models import User

GREEN  = "\033[92m"
RED    = "\033[91m"
YELLOW = "\033[93m"
BOLD   = "\033[1m"
CYAN   = "\033[96m"
RESET  = "\033[0m"


# =========================
# COUNT FUNCTIONS
# =========================
def count_cassandra(model, name):
    try:
        count = len(list(model.objects.all()))
        print(f"   {YELLOW}→ [Cassandra] {name}: {count} enregistrement(s){RESET}")
        return count
    except Exception as e:
        print(f"   {RED}→ [Cassandra] {name}: Erreur - {str(e)}{RESET}")
        return 0


def count_sqlite(model, name):
    try:
        count = model.objects.using('default').count()
        print(f"   {CYAN}→ [SQLite]    {name}: {count} enregistrement(s){RESET}")
        return count
    except Exception as e:
        print(f"   {RED}→ [SQLite]    {name}: Erreur - {str(e)}{RESET}")
        return 0


# =========================
# CLEAR FUNCTIONS
# =========================
def clear_cassandra(model, name):
    try:
        items = list(model.objects.all())
        count = len(items)
        for item in items:
            item.delete()
        print(f"{GREEN}✓ [Cassandra] {name}: {count} supprimé(s){RESET}")
    except Exception as e:
        print(f"{RED}✗ [Cassandra] {name}: Erreur - {str(e)}{RESET}")


def clear_sqlite(model, name, using='default'):
    try:
        count = model.objects.using(using).count()
        model.objects.using(using).all().delete()
        print(f"{GREEN}✓ [SQLite]    {name}: {count} supprimé(s){RESET}")
    except Exception as e:
        print(f"{RED}✗ [SQLite]    {name}: Erreur - {str(e)}{RESET}")


# =========================
# MAIN
# =========================
if __name__ == "__main__":
    print(f"\n{BOLD}{'='*55}{RESET}")
    print(f"{BOLD}  SUPPRESSION DE TOUTES LES DONNÉES{RESET}")
    print(f"{BOLD}{'='*55}{RESET}")

    # --- Avant suppression ---
    print(f"\n{BOLD}Avant suppression :{RESET}")
    print(f"  {BOLD}Cassandra :{RESET}")
    count_cassandra(Transactions, "Transactions")
    count_cassandra(Accounts, "Accounts")
    count_cassandra(Users, "Users")

    print(f"  {BOLD}SQLite (Auth) :{RESET}")
    count_sqlite(User, "Django Users")

    # --- Confirmation ---
    print(f"\n{YELLOW}⚠  Cette action est irréversible !{RESET}")
    print(f"{YELLOW}   Toutes les données Cassandra ET Django seront supprimées.{RESET}")
    confirm = input("\nConfirmer la suppression ? (oui/non) : ").strip().lower()

    if confirm != "oui":
        print(f"\n{YELLOW}Annulé. Aucune donnée supprimée.{RESET}\n")
        sys.exit(0)

    # --- Suppression Cassandra ---
    print(f"\n{BOLD}Suppression Cassandra...{RESET}")
    clear_cassandra(Transactions, "Transactions")
    clear_cassandra(Accounts, "Accounts")
    clear_cassandra(Users, "Users")

    # --- Suppression SQLite (Django auth) ---
    print(f"\n{BOLD}Suppression SQLite (Auth)...{RESET}")

    # JWT tokens (si utilisés)
    try:
        from rest_framework_simplejwt.token_blacklist.models import (
            BlacklistedToken,
            OutstandingToken
        )
        clear_sqlite(BlacklistedToken, "BlacklistedToken")
        clear_sqlite(OutstandingToken, "OutstandingToken")
    except Exception as e:
        print(f"{YELLOW}⚠ JWT blacklist non disponible: {e}{RESET}")

    # Django users
    keep_superusers = input("\nGarder les superusers Django ? (oui/non) : ").strip().lower()

    if keep_superusers == "oui":
        try:
            count = User.objects.using('default').filter(is_superuser=False).count()
            User.objects.using('default').filter(is_superuser=False).delete()
            print(f"{GREEN}✓ [SQLite] Django Users (non-superusers): {count} supprimé(s){RESET}")
        except Exception as e:
            print(f"{RED}✗ [SQLite] Django Users: Erreur - {str(e)}{RESET}")
    else:
        clear_sqlite(User, "Django Users (tous)")

    # --- Après suppression ---
    print(f"\n{BOLD}Après suppression :{RESET}")
    print(f"  {BOLD}Cassandra :{RESET}")
    count_cassandra(Transactions, "Transactions")
    count_cassandra(Accounts, "Accounts")
    count_cassandra(Users, "Users")

    print(f"  {BOLD}SQLite (Auth) :{RESET}")
    count_sqlite(User, "Django Users")

    print(f"\n{GREEN}{BOLD}✓ Nettoyage terminé avec succès !{RESET}\n")