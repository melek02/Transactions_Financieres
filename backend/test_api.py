import requests
import json
import uuid
import time
from datetime import datetime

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

TEST_CIN      = f"CIN{int(time.time())}"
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
        print(f"{RED}✗ {operation}: HTTP {response.status_code} (expected {expected_status}){RESET}")
        if data:
            print(f"   {RED}→ Error: {json.dumps(data, default=str)[:400]}{RESET}")
    return data


def print_summary():
    total = passed + failed
    print(f"\n{BOLD}{'='*60}{RESET}")
    print(f"{BOLD}FINAL RESULTS: {total} tests{RESET}")
    print(f"  {GREEN}✓ Passed : {passed}{RESET}")
    print(f"  {RED}✗ Failed : {failed}{RESET}")
    print(f"{BOLD}{'='*60}{RESET}\n")


# ============================================================
#  AUTH TESTS
# ============================================================
def test_auth():
    global ACCESS_TOKEN, REFRESH_TOKEN
    print_header("AUTH TESTS")

    # REGISTER
    print(f"\n{BOLD}[REGISTER]{RESET}")
    print(f"   {YELLOW}→ CIN used: {TEST_CIN}{RESET}")
    r = requests.post(f"{BASE_URL}/auth/register/", json={
        "cin":          TEST_CIN,
        "email":        f"{TEST_CIN}@example.com",
        "phone_number": "22334455",
        "password":     TEST_PASSWORD,
    })
    data = check("POST /auth/register/", r, 201)
    if data and 'tokens' in data:
        ACCESS_TOKEN  = data['tokens']['access']
        REFRESH_TOKEN = data['tokens']['refresh']
        print(f"   {YELLOW}→ Token received after register{RESET}")

    # REGISTER duplicate CIN
    print(f"\n{BOLD}[REGISTER - duplicate CIN]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/register/", json={
        "cin":          TEST_CIN,
        "email":        "other@example.com",
        "phone_number": "99887766",
        "password":     TEST_PASSWORD,
    })
    check("POST /auth/register/ (duplicate CIN)", r, 400)

    # REGISTER short password
    print(f"\n{BOLD}[REGISTER - short password]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/register/", json={
        "cin":          f"CIN{int(time.time())}x",
        "email":        "short@example.com",
        "phone_number": "11223344",
        "password":     "123",
    })
    check("POST /auth/register/ (short password)", r, 400)

    # LOGIN correct
    print(f"\n{BOLD}[LOGIN]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/login/", json={
        "cin":      TEST_CIN,
        "password": TEST_PASSWORD,
    })
    data = check("POST /auth/login/", r, 200)
    if data and 'tokens' in data:
        ACCESS_TOKEN  = data['tokens']['access']
        REFRESH_TOKEN = data['tokens']['refresh']
        print(f"   {YELLOW}→ Token received after login{RESET}")

    # LOGIN wrong password
    print(f"\n{BOLD}[LOGIN - wrong password]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/login/", json={
        "cin":      TEST_CIN,
        "password": "wrongpass",
    })
    check("POST /auth/login/ (wrong password)", r, 401)

    # ME
    print(f"\n{BOLD}[ME]{RESET}")
    r = requests.get(f"{BASE_URL}/auth/me/", headers=headers())
    check("GET /auth/me/", r, 200)

    # Access without token
    print(f"\n{BOLD}[ACCESS WITHOUT TOKEN - should be 401]{RESET}")
    r = requests.get(f"{BASE_URL}/users/")
    check("GET /users/ (no token)", r, 401)

    # REFRESH TOKEN
    print(f"\n{BOLD}[REFRESH TOKEN]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/refresh/", json={"refresh": REFRESH_TOKEN})
    data = check("POST /auth/refresh/", r, 200)
    if data and 'access' in data:
        ACCESS_TOKEN = data['access']
        print(f"   {YELLOW}→ Access token refreshed{RESET}")

    # LOGOUT
    print(f"\n{BOLD}[LOGOUT]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/logout/",
                      headers=headers(),
                      json={"refresh": REFRESH_TOKEN})
    check("POST /auth/logout/", r, 200)

    # RE-LOGIN
    print(f"\n{BOLD}[RE-LOGIN]{RESET}")
    r = requests.post(f"{BASE_URL}/auth/login/", json={
        "cin":      TEST_CIN,
        "password": TEST_PASSWORD,
    })
    data = check("POST /auth/login/ (re-login)", r, 200)
    if data and 'tokens' in data:
        ACCESS_TOKEN  = data['tokens']['access']
        REFRESH_TOKEN = data['tokens']['refresh']
        print(f"   {YELLOW}→ Token reloaded{RESET}")


# ============================================================
#  USERS TESTS
# ============================================================
def test_users():
    print_header("USERS TESTS")
    user_id = None

    print(f"\n{BOLD}[CREATE]{RESET}")
    r = requests.post(f"{BASE_URL}/users/", headers=headers(), json={
        "cin":          f"CIN{int(time.time())}",
        "email":        "ahmed@example.com",
        "phone_number": "22334455",
        "password":     "hashed_password_123",
    })
    data = check("POST /users/", r, 201)
    if data:
        user_id = data.get("user_id")

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/users/", headers=headers())
    data = check("GET /users/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} users found{RESET}")

    if user_id:
        print(f"\n{BOLD}[RETRIEVE]{RESET}")
        r = requests.get(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"GET /users/{user_id}/", r, 200)

        print(f"\n{BOLD}[UPDATE]{RESET}")
        r = requests.put(f"{BASE_URL}/users/{user_id}/", headers=headers(), json={
            "cin":          f"CIN{int(time.time())}up",
            "email":        "ahmed_updated@example.com",
            "phone_number": "99887766",
            "password":     "new_hash",
        })
        check(f"PUT /users/{user_id}/", r, 200)

        print(f"\n{BOLD}[DELETE]{RESET}")
        r = requests.delete(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"DELETE /users/{user_id}/", r, 204)

        print(f"\n{BOLD}[RETRIEVE after DELETE - should be 404]{RESET}")
        r = requests.get(f"{BASE_URL}/users/{user_id}/", headers=headers())
        check(f"GET /users/{user_id}/ (after delete)", r, 404)


# ============================================================
#  ACCOUNTS TESTS
# ============================================================
def test_accounts():
    print_header("ACCOUNTS TESTS")

    # Create a user first
    r = requests.post(f"{BASE_URL}/users/", headers=headers(), json={
        "cin":          f"CIN{int(time.time())}acc",
        "email":        f"acc_{int(time.time())}@example.com",
        "phone_number": "55667788",
        "password":     "hash123",
    })
    user_id = r.json().get("user_id") if r.status_code == 201 else str(uuid.uuid4())

    print(f"\n{BOLD}[CREATE]{RESET}")
    r = requests.post(f"{BASE_URL}/accounts/", headers=headers(), json={
        "user_id": user_id,
        "rib":     "TN5900100001000000000123",
        "balance": "5000.00",
    })
    data = check("POST /accounts/", r, 201)
    account_id = data.get("account_id") if data else None

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/accounts/", headers=headers())
    data = check("GET /accounts/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} accounts found{RESET}")

    if account_id:
        print(f"\n{BOLD}[RETRIEVE]{RESET}")
        r = requests.get(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"GET /accounts/{account_id}/", r, 200)

        print(f"\n{BOLD}[UPDATE]{RESET}")
        r = requests.put(f"{BASE_URL}/accounts/{account_id}/", headers=headers(), json={
            "user_id": user_id,
            "rib":     "TN5900100001000000000123",
            "balance": "9999.00",
        })
        check(f"PUT /accounts/{account_id}/", r, 200)

        print(f"\n{BOLD}[DELETE]{RESET}")
        r = requests.delete(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"DELETE /accounts/{account_id}/", r, 204)

        print(f"\n{BOLD}[RETRIEVE after DELETE - should be 404]{RESET}")
        r = requests.get(f"{BASE_URL}/accounts/{account_id}/", headers=headers())
        check(f"GET /accounts/{account_id}/ (after delete)", r, 404)


# ============================================================
#  TRANSACTIONS TESTS
# ============================================================
def test_transactions():
    print_header("TRANSACTIONS TESTS")

    # Create user + account
    user_r = requests.post(f"{BASE_URL}/users/", headers=headers(), json={
        "cin":          f"CIN{int(time.time())}tx",
        "email":        f"tx_{int(time.time())}@example.com",
        "phone_number": "44556677",
        "password":     "txhash",
    })
    user_id = user_r.json().get("user_id") if user_r.status_code == 201 else str(uuid.uuid4())

    acc_r = requests.post(f"{BASE_URL}/accounts/", headers=headers(), json={
        "user_id": user_id,
        "rib":     "TN5900100001000000000TX",
        "balance": "10000.00",
    })
    account_id = acc_r.json().get("account_id") if acc_r.status_code == 201 else str(uuid.uuid4())
    src_id     = str(uuid.uuid4())
    dst_id     = str(uuid.uuid4())

    print(f"\n{BOLD}[CREATE - CREDIT]{RESET}")
    r = requests.post(f"{BASE_URL}/transactions/", headers=headers(), json={
        "account_id":             account_id,
        "source_account_id":      src_id,
        "destination_account_id": dst_id,
        "transaction_type":       "CREDIT",
        "amount":                 "1500.00",
        "description":            "Salary April 2026",
        "status":                 "VALIDEE",
    })
    data = check("POST /transactions/ (CREDIT)", r, 201)
    transaction_id = data.get("transaction_id") if data else None

    print(f"\n{BOLD}[CREATE - DEBIT]{RESET}")
    r = requests.post(f"{BASE_URL}/transactions/", headers=headers(), json={
        "account_id":             account_id,
        "source_account_id":      src_id,
        "destination_account_id": dst_id,
        "transaction_type":       "DEBIT",
        "amount":                 "250.00",
        "description":            "Electricity bill",
        "status":                 "VALIDEE",
    })
    check("POST /transactions/ (DEBIT)", r, 201)

    print(f"\n{BOLD}[LIST]{RESET}")
    r = requests.get(f"{BASE_URL}/transactions/", headers=headers())
    data = check("GET /transactions/", r, 200)
    if data:
        print(f"   {YELLOW}→ {len(data)} transactions found{RESET}")

    if transaction_id:
        print(f"\n{BOLD}[RETRIEVE]{RESET}")
        r = requests.get(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"GET /transactions/{transaction_id}/", r, 200)

        print(f"\n{BOLD}[UPDATE]{RESET}")
        r = requests.put(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers(), json={
            "account_id":             account_id,
            "source_account_id":      src_id,
            "destination_account_id": dst_id,
            "transaction_type":       "CREDIT",
            "amount":                 "1500.00",
            "description":            "Updated salary",
            "status":                 "ANNULEE",
        })
        check(f"PUT /transactions/{transaction_id}/", r, 200)

        print(f"\n{BOLD}[DELETE]{RESET}")
        r = requests.delete(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"DELETE /transactions/{transaction_id}/", r, 204)

        print(f"\n{BOLD}[RETRIEVE after DELETE - should be 404]{RESET}")
        r = requests.get(f"{BASE_URL}/transactions/{transaction_id}/", headers=headers())
        check(f"GET /transactions/{transaction_id}/ (after delete)", r, 404)


# ============================================================
#  CONNECTION TEST
# ============================================================
def test_connection():
    print_header("CONNECTION TEST")
    try:
        r = requests.get(f"{BASE_URL}/", timeout=5)
        if r.status_code in (200, 401):
            print(f"{GREEN}✓ Django server reachable at {BASE_URL}{RESET}")
            return True
        else:
            print(f"{RED}✗ Server responded with HTTP {r.status_code}{RESET}")
            return False
    except requests.exceptions.ConnectionError:
        print(f"{RED}✗ Cannot connect to {BASE_URL}{RESET}")
        print(f"{YELLOW}  → Start the server first: python manage.py runserver{RESET}")
        return False


# ============================================================
#  MAIN
# ============================================================
if __name__ == "__main__":
    print(f"\n{BOLD}{'='*60}{RESET}")
    print(f"{BOLD}  FULL API + JWT AUTH TESTS{RESET}")
    print(f"{BOLD}  {datetime.now().strftime('%d/%m/%Y %H:%M:%S')}{RESET}")
    print(f"{BOLD}  Test CIN: {TEST_CIN}{RESET}")
    print(f"{BOLD}{'='*60}{RESET}")

    if not test_connection():
        print(f"\n{RED}Tests cancelled - server unreachable.{RESET}\n")
        exit(1)

    test_auth()

    if not ACCESS_TOKEN:
        print(f"\n{RED}Could not get a token. CRUD tests cancelled.{RESET}\n")
        exit(1)

    test_users()
    test_accounts()
    test_transactions()

    print_summary()