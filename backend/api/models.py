import django_cassandra_engine.models
from cassandra.cqlengine import columns
import uuid
from datetime import datetime


# =========================
# USERS
# =========================
class Users(django_cassandra_engine.models.DjangoCassandraModel):
    user_id = columns.UUID(primary_key=True, default=uuid.uuid4)

    username = columns.Text()
    email = columns.Text()
    full_name = columns.Text()

    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        db_table = 'users'


# =========================
# ACCOUNTS
# =========================
class Accounts(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True, default=uuid.uuid4)

    user_id = columns.UUID(index=True)

    rib = columns.Text(index=True)
    iban = columns.Text(index=True)

    balance = columns.Decimal()
    currency = columns.Text(default='EUR')

    is_active = columns.Boolean(default=True)

    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        db_table = 'accounts'


# =========================
# CARDS
# =========================
class Cards(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True)

    card_id = columns.UUID(
        primary_key=True,
        default=uuid.uuid4
    )

    card_number_masked = columns.Text()   # 1234 **** **** 5678
    holder_name = columns.Text()
    expiry_date = columns.Text()          # MM/YY

    card_type = columns.Text()            # VISA / MASTERCARD

    is_active = columns.Boolean(default=True)

    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        db_table = 'cards'


# =========================
# TRANSACTIONS
# =========================
class Transactions(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True)

    transaction_id = columns.UUID(
        primary_key=True,
        default=uuid.uuid4,
        clustering_order="DESC"
    )

    transaction_type = columns.Text()   # DEBIT / CREDIT / TRANSFER / PAYMENT
    amount = columns.Decimal()

    transaction_date = columns.DateTime(default=datetime.now)

    description = columns.Text()
    status = columns.Text()  # VALIDEE / EN_ATTENTE

    # optionnel (utile pour paiements carte)
    card_id = columns.UUID()

    class Meta:
        db_table = 'transactions'

# =========================
# BENEFICIARIES
# =========================
class Beneficiaries(django_cassandra_engine.models.DjangoCassandraModel):
    user_id = columns.UUID(primary_key=True)   # partition key

    beneficiary_id = columns.UUID(
        primary_key=True,
        default=uuid.uuid4
    )

    name = columns.Text()
    rib = columns.Text()
    iban = columns.Text()

    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        db_table = 'beneficiaries'


# =========================
# DAILY SUMMARY (ANALYSE)
# =========================
class DailySummary(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True)
    date_bucket = columns.Date(primary_key=True)

    total_debit = columns.Decimal(default=0)
    total_credit = columns.Decimal(default=0)

    class Meta:
        db_table = 'daily_summary'