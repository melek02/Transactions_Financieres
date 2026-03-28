import requests
import json
import uuid
import time
from datetime import datetime, date

BASE_URL = "http://127.0.0.1:8000/api"

GREEN  = "\033[92m"
RED    = "\033[91m"
YELLOW = "\033[93m"
BLUE   = "\033[94m"
RESET  = "\033[0m"
BOLD   = "\033[1m"

passed = 0
failed = 0
ACCESS_TOKEN  = None
REFRESH_TOKEN = None

# Username unique à chaque exécution pour éviter les conflits
TEST_USERNAME = f"testuser_{int(time.time())}"
TEST_PASSWORD = "password123"


def headers():
    return {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {ACCESS_TOKEN}"
    }


def print_header(title):
    print(f"\n{BOLD}{BLUE}{'='*60}{RESET}")
    print(f"{BOLD}{BLUE}  {title}{RESET}")
    print(f"{BOLD}{BLUE}{'='*60}{RESET}")


def check(operation, response, expected_status):
    global passed, failed
    try:
        data = response.json()
    except Exception:
        data = None

    if response.status_code == expected_status:
        passed += 1
        print(f"{GREEN}✓ {operation}: HTTP {response.status_code}{RESET}")
        if data:
            print(f"   {YELLOW}→ {json.dumps(data, indent=2, default=str)[:400]}{RESET}")
    else:
        failed += 1
        print(f"{RED}✗ {operation}: HTTP {response.status_code} (attendu {expected_status}){RESET}")
        if data:
            print(f"   {RED}→ Erreur: {json.dumps(data, default=str)[:400]}{RESET}")
    return data


def print_summary():
    total = passed + failed
    print(f"\n{BOLD}{'='*60}{RESET}")
    print(f"{BOLD}RÉSULTATS FINAUX: {total} tests{RESET}")
    print(f"  {GREEN}✓ Réussis : {passed}{RESET}")
    print(f"  {RED}✗ Échoués : {failed}{RESET}")
    print(f"{BOLD}{'='*60}{RESET}\n")


# ============================================================
#  TESTS AUTHENTIFICATION
# ============================================================
def test_auth():
    global ACCESS_TOKEN, REFRESH_TOKEN
    print_header("TESTS AUTHENTIFICATION")

    # --- REGISTER (nouveau username unique) ---
    print(f"\n{BOLD}[REGISTER]{RESET}")
    print(f"   {YELLOW}→ Username utilisé: {TEST_USERNAME}{RESET}")
    r = requests.post(f"{BASE_URL}/auth/register/", json={
        "username": TEST_USERNAME,
        "email": f"{TEST_USERNAME}@example.com",
        "password": TEST_PASSWORD,
        "full_name": "Test JWT User"
    })
    data = check("POST /auth/register/", r, 201)
    if data and 'tokens' in data:
        ACCESS_TOKEN  = data['tokens']['access']
        REFRESH_TOKEN = data['tokens']['refresh']
        print(f"   {YELLOW}→ Token récupéré après register{RESET}")

    # --- REGISTER username déjà pris ---
    print(f"\n{BOLD}[REGISTER - username déjà pris]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/register/", json={
        "username": TEST_USERNAME,
        "email": "autre@example.com",
        "password": TEST_PASSWORD,
        "full_name": "Autre User"
    })
    check("POST /auth/register/ (username pris)", r, 400)

    # --- REGISTER mot de passe trop court ---
    print(f"\n{BOLD}[REGISTER - mot de passe trop court]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/register/", json={
        "username": f"short_{int(time.time())}",
        "email": "short@example.com",
        "password": "123",
        "full_name": "Short User"
    })
    check("POST /auth/register/ (mdp court)", r, 400)

    # --- LOGIN correct ---
    print(f"\n{BOLD}[LOGIN]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/login/", json={
        "username": TEST_USERNAME,
        "password": TEST_PASSWORD
    })
    data = check("POST /auth/login/", r, 200)
    if data and 'tokens' in data:
        ACCESS_TOKEN  = data['tokens']['access']
        REFRESH_TOKEN = data['tokens']['refresh']
        print(f"   {YELLOW}→ Token récupéré après login{RESET}")

    # --- LOGIN mauvais mot de passe ---
    print(f"\n{BOLD}[LOGIN - mauvais mot de passe]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/login/", json={
        "username": TEST_USERNAME,
        "password": "mauvais_mdp"
    })
    check("POST /auth/login/ (mauvais mdp)", r, 401)

    # --- ME ---
    print(f"\n{BOLD}[ME - profil utilisateur connecté]{RESET}")
    r = requests.get(f"{BASE_URL}/auth/me/", headers=headers())
    check("GET /auth/me/", r, 200)

    # --- Accès sans token ---
    print(f"\n{BOLD}[ACCÈS SANS TOKEN - doit être 401]{RESET}")
    r = requests.get(f"{BASE_URL}/users/")
    check("GET /users/ (sans token)", r, 401)

    # --- REFRESH TOKEN ---
    print(f"\n{BOLD}[REFRESH TOKEN]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/refresh/", json={"refresh": REFRESH_TOKEN})
    data = check("POST /auth/refresh/", r, 200)
    if data and 'access' in data:
        ACCESS_TOKEN = data['access']
        print(f"   {YELLOW}→ Access token rafraîchi{RESET}")

    # --- LOGOUT ---
    print(f"\n{BOLD}[LOGOUT]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/logout/",
                      headers=headers(),
                      json={"refresh": REFRESH_TOKEN})
    check("POST /auth/logout/", r, 200)

    # --- RE-LOGIN pour continuer les tests ---
    print(f"\n{BOLD}[RE-LOGIN pour continuer les tests]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/login/", json={
        "username": TEST_USERNAME,
        "password": TEST_PASSWORD
    })
    data = check("POST /auth/login/ (re-login)", r, 200)
    if data and 'tokens' in data:
        ACCESS_TOKEN  = data['tokens']['access']
        REFRESH_TOKEN = data['tokens']['refresh']
        print(f"   {YELLOW}→ Token rechargé{RESET}")


# ============================================================
#  TESTS USERS
# ============================================================
def test_users():
    print_header("TESTS USERS (avec JWT)")
    user_id = None

    print(f"\n{BOLD}[CREATE]{RESET}")
    r = requests.post(f"{BASE_URL}/users/", headers=headers(), json={
        "username": "ahmed_ben_ali",
        "email": "ahmed@example.com",
        "password_hash": "hashed_password_123",
        "full_name": "Ahmed Ben Ali"
    })
    data = check("POST /users/", r, 201)
    if data:
        user_id = data.get("user_id")

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/users/", headers=headers())
    data = check("GET /users/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} users trouvés{RESET}")

    if user_id:
        print(f"\n{BOLD}[RETRIEVE]{RESET}")
        r = requests.get(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"GET /users/{user_id}/", r, 200)

        print(f"\n{BOLD}[UPDATE]{RESET}")
        r = requests.put(f"{BASE_URL}/users/{user_id}/", headers=headers(), json={
            "username": "ahmed_updated",
            "email": "ahmed_updated@example.com",
            "password_hash": "new_hash",
            "full_name": "Ahmed Updated"
        })
        check(f"PUT /users/{user_id}/", r, 200)

        print(f"\n{BOLD}[RETRIEVE après UPDATE]{RESET}")
        r = requests.get(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"GET /users/{user_id}/ (après update)", r, 200)

        print(f"\n{BOLD}[DELETE]{RESET}")
        r = requests.delete(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"DELETE /users/{user_id}/", r, 204)

        print(f"\n{BOLD}[RETRIEVE après DELETE - doit être 404]{RESET}")
        r = requests.get(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"GET /users/{user_id}/ (après delete)", r, 404)


# ============================================================
#  TESTS ACCOUNTS
# ============================================================
def test_accounts():
    print_header("TESTS ACCOUNTS (avec JWT)")

    # Créer un user pour avoir un user_id
    r = requests.post(f"{BASE_URL}/users/", headers=headers(), json={
        "username": f"compte_user_{int(time.time())}",
        "email": f"compte_{int(time.time())}@example.com",
        "password_hash": "hash123",
        "full_name": "Compte User"
    })
    user_id = r.json().get("user_id") if r.status_code == 201 else str(uuid.uuid4())

    print(f"\n{BOLD}[CREATE]{RESET}")
    r = requests.post(f"{BASE_URL}/accounts/", headers=headers(), json={
        "user_id": user_id,
        "account_number": "TN59-AUTH-0001",
        "account_type": "COURANT",
        "balance": "5000.00",
        "currency": "TND"
    })
    data = check("POST /accounts/", r, 201)
    account_id = data.get("account_id") if data else None

    print(f"\n{BOLD}[CREATE 2ème - EPARGNE]{RESET}")
    r = requests.post(f"{BASE_URL}/accounts/", headers=headers(), json={
        "user_id": user_id,
        "account_number": "TN59-AUTH-0002",
        "account_type": "EPARGNE",
        "balance": "12000.00",
        "currency": "TND"
    })
    check("POST /accounts/ (EPARGNE)", r, 201)

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/accounts/", headers=headers())
    data = check("GET /accounts/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} comptes trouvés{RESET}")

    if account_id:
        print(f"\n{BOLD}[RETRIEVE]{RESET}")
        r = requests.get(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"GET /accounts/{account_id}/", r, 200)

        print(f"\n{BOLD}[UPDATE]{RESET}")
        r = requests.put(f"{BASE_URL}/accounts/{account_id}/", headers=headers(), json={
            "user_id": user_id,
            "account_number": "TN59-AUTH-0001",
            "account_type": "COURANT",
            "balance": "9999.00",
            "currency": "TND"
        })
        check(f"PUT /accounts/{account_id}/", r, 200)

        print(f"\n{BOLD}[RETRIEVE après UPDATE]{RESET}")
        r = requests.get(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"GET /accounts/{account_id}/ (après update)", r, 200)

        print(f"\n{BOLD}[DELETE]{RESET}")
        r = requests.delete(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"DELETE /accounts/{account_id}/", r, 204)

        print(f"\n{BOLD}[RETRIEVE après DELETE - doit être 404]{RESET}")
        r = requests.get(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"GET /accounts/{account_id}/ (après delete)", r, 404)


# ============================================================
#  TESTS TRANSACTIONS
# ============================================================
def test_transactions():
    print_header("TESTS TRANSACTIONS (avec JWT)")

    # Créer user + account
    user_r = requests.post(f"{BASE_URL}/users/", headers=headers(), json={
        "username": f"tx_user_{int(time.time())}",
        "email": f"tx_{int(time.time())}@example.com",
        "password_hash": "txhash",
        "full_name": "TX User"
    })
    user_id = user_r.json().get("user_id") if user_r.status_code == 201 else str(uuid.uuid4())

    acc_r = requests.post(f"{BASE_URL}/accounts/", headers=headers(), json={
        "user_id": user_id,
        "account_number": "TN59-TX-AUTH",
        "account_type": "COURANT",
        "balance": "10000.00",
        "currency": "TND"
    })
    account_id = acc_r.json().get("account_id") if acc_r.status_code == 201 else str(uuid.uuid4())

    print(f"\n{BOLD}[CREATE - CREDIT]{RESET}")
    r = requests.post(f"{BASE_URL}/transactions/", headers=headers(), json={
        "account_id": account_id,
        "transaction_type": "CREDIT",
        "amount": "1500.00",
        "description": "Salaire mars 2026",
        "status": "VALIDEE"
    })
    data = check("POST /transactions/ (CREDIT)", r, 201)
    transaction_id = data.get("transaction_id") if data else None

    print(f"\n{BOLD}[CREATE - DEBIT]{RESET}")
    r = requests.post(f"{BASE_URL}/transactions/", headers=headers(), json={
        "account_id": account_id,
        "transaction_type": "DEBIT",
        "amount": "250.00",
        "description": "Facture STEG",
        "status": "VALIDEE"
    })
    check("POST /transactions/ (DEBIT)", r, 201)

    print(f"\n{BOLD}[CREATE - EN_ATTENTE]{RESET}")
    r = requests.post(f"{BASE_URL}/transactions/", headers=headers(), json={
        "account_id": account_id,
        "transaction_type": "DEBIT",
        "amount": "800.00",
        "description": "Achat en ligne",
        "status": "EN_ATTENTE"
    })
    check("POST /transactions/ (EN_ATTENTE)", r, 201)

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/transactions/", headers=headers())
    data = check("GET /transactions/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} transactions trouvées{RESET}")

    if transaction_id:
        print(f"\n{BOLD}[RETRIEVE]{RESET}")
        r = requests.get(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"GET /transactions/{transaction_id}/", r, 200)

        print(f"\n{BOLD}[UPDATE - changer statut]{RESET}")
        r = requests.put(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers(), json={
            "account_id": account_id,
            "transaction_type": "CREDIT",
            "amount": "1500.00",
            "description": "Salaire modifié",
            "status": "ANNULEE"
        })
        check(f"PUT /transactions/{transaction_id}/", r, 200)

        print(f"\n{BOLD}[RETRIEVE après UPDATE]{RESET}")
        r = requests.get(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"GET /transactions/{transaction_id}/ (après update)", r, 200)

        print(f"\n{BOLD}[DELETE]{RESET}")
        r = requests.delete(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"DELETE /transactions/{transaction_id}/", r, 204)

        print(f"\n{BOLD}[RETRIEVE après DELETE - doit être 404]{RESET}")
        r = requests.get(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"GET /transactions/{transaction_id}/ (après delete)", r, 404)


# ============================================================
#  TESTS DAILY SUMMARY
# ============================================================
def test_daily_summary():
    print_header("TESTS DAILY SUMMARY (avec JWT)")
    summary_account_id = str(uuid.uuid4())

    print(f"\n{BOLD}[CREATE]{RESET}")
    r = requests.post(f"{BASE_URL}/daily-summary/", headers=headers(), json={
        "account_id": summary_account_id,
        "date_bucket": str(date.today()),
        "total_debit": "1250.00",
        "total_credit": "3000.00",
        "transaction_count": 5
    })
    check("POST /daily-summary/", r, 201)

    print(f"\n{BOLD}[CREATE 2ème]{RESET}")
    r = requests.post(f"{BASE_URL}/daily-summary/", headers=headers(), json={
        "account_id": str(uuid.uuid4()),
        "date_bucket": str(date.today()),
        "total_debit": "500.00",
        "total_credit": "1500.00",
        "transaction_count": 3
    })
    check("POST /daily-summary/ (2ème)", r, 201)

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/daily-summary/", headers=headers())
    data = check("GET /daily-summary/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} résumés trouvés{RESET}")

    print(f"\n{BOLD}[RETRIEVE]{RESET}")
    r = requests.get(f"{BASE_URL}/daily-summary/{summary_account_id}/", headers=headers())
    check(f"GET /daily-summary/{summary_account_id}/", r, 200)

    print(f"\n{BOLD}[UPDATE]{RESET}")
    r = requests.put(f"{BASE_URL}/daily-summary/{summary_account_id}/", headers=headers(), json={
        "account_id": summary_account_id,
        "date_bucket": str(date.today()),
        "total_debit": "2000.00",
        "total_credit": "5000.00",
        "transaction_count": 10
    })
    check(f"PUT /daily-summary/{summary_account_id}/", r, 200)

    print(f"\n{BOLD}[RETRIEVE après UPDATE]{RESET}")
    r = requests.get(f"{BASE_URL}/daily-summary/{summary_account_id}/", headers=headers())
    check(f"GET /daily-summary/{summary_account_id}/ (après update)", r, 200)

    print(f"\n{BOLD}[DELETE]{RESET}")
    r = requests.delete(f"{BASE_URL}/daily-summary/{summary_account_id}/", headers=headers())
    check(f"DELETE /daily-summary/{summary_account_id}/", r, 204)

    print(f"\n{BOLD}[RETRIEVE après DELETE - doit être 404]{RESET}")
    r = requests.get(f"{BASE_URL}/daily-summary/{summary_account_id}/", headers=headers())
    check(f"GET /daily-summary/{summary_account_id}/ (après delete)", r, 404)


# ============================================================
#  TEST CONNEXION
# ============================================================
def test_connection():
    print_header("TEST DE CONNEXION")
    try:
        r = requests.get(f"{BASE_URL}/", timeout=5)
        if r.status_code in (200, 401):
            print(f"{GREEN}✓ Serveur Django accessible sur {BASE_URL}{RESET}")
            return True
        else:
            print(f"{RED}✗ Serveur répond avec HTTP {r.status_code}{RESET}")
            return False
    except requests.exceptions.ConnectionError:
        print(f"{RED}✗ Impossible de se connecter à {BASE_URL}{RESET}")
        print(f"{YELLOW}  → Lancez d'abord : python manage.py runserver{RESET}")
        return False


# ============================================================
#  MAIN
# ============================================================
if __name__ == "__main__":
    print(f"\n{BOLD}{'='*60}{RESET}")
    print(f"{BOLD}  TESTS COMPLETS API + AUTH JWT{RESET}")
    print(f"{BOLD}  {datetime.now().strftime('%d/%m/%Y %H:%M:%S')}{RESET}")
    print(f"{BOLD}  Username de test: {TEST_USERNAME}{RESET}")
    print(f"{BOLD}{'='*60}{RESET}")

    if not test_connection():
        print(f"\n{RED}Tests annulés - serveur inaccessible.{RESET}\n")
        exit(1)

    # 1. Auth en premier
    test_auth()

    if not ACCESS_TOKEN:
        print(f"\n{RED}Impossible de récupérer un token. Tests CRUD annulés.{RESET}\n")
        exit(1)

    # 2. CRUD protégés
    test_users()
    test_accounts()
    test_transactions()
    test_daily_summary()

    print_summary()