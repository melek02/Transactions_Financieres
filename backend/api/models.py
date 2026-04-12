import django_cassandra_engine.models
from cassandra.cqlengine import columns
import uuid
from datetime import datetime


# =========================
# ENUM (TransactionType)
# =========================
class TransactionType:
    DEBIT = "DEBIT"
    CREDIT = "CREDIT"
    TRANSFER = "TRANSFER"


# =========================
# USERS
# =========================
class Users(django_cassandra_engine.models.DjangoCassandraModel):
    user_id = columns.UUID(primary_key=True, default=uuid.uuid4)

    cin = columns.Text()
    email = columns.Text()
    phone_number = columns.Text()
    password = columns.Text()

    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        db_table = 'users'


# =========================
# ACCOUNTS
# =========================
class Accounts(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True, default=uuid.uuid4)

    user_id = columns.UUID(index=True)

    rib = columns.Text()
    balance = columns.Decimal()

    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        db_table = 'accounts'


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

    source_account_id = columns.UUID()
    destination_account_id = columns.UUID()

    transaction_type = columns.Text()
    amount = columns.Decimal()
    transaction_date = columns.DateTime(default=datetime.now)

    description = columns.Text()
    status = columns.Text()

    class Meta:
        db_table = 'transactions'
        get_pk_field = 'account_id'  