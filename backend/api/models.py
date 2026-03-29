import django_cassandra_engine.models
from cassandra.cqlengine import columns
import uuid
from datetime import datetime


class Users(django_cassandra_engine.models.DjangoCassandraModel):
    user_id = columns.UUID(primary_key=True, default=uuid.uuid4)
    username = columns.Text()
    email = columns.Text()
    password_hash = columns.Text()
    full_name = columns.Text()
    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        get_pk_field = 'user_id'
        db_table = 'users'


class Accounts(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True, default=uuid.uuid4)
    user_id = columns.UUID()
    account_number = columns.Text()
    account_type = columns.Text()
    balance = columns.Decimal()
    currency = columns.Text(default='TND')
    created_at = columns.DateTime(default=datetime.now)

    class Meta:
        get_pk_field = 'account_id'
        db_table = 'accounts'


class Transactions(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True)           # partition key
    transaction_id = columns.UUID(primary_key=True, clustering_order="DESC", default=uuid.uuid4)  # clustering key
    transaction_date = columns.DateTime(default=datetime.now)
    transaction_type = columns.Text()
    amount = columns.Decimal()
    description = columns.Text()
    status = columns.Text(default='VALIDEE')

    class Meta:
        get_pk_field = 'account_id'
        db_table = 'transactions'


class DailySummary(django_cassandra_engine.models.DjangoCassandraModel):
    account_id = columns.UUID(primary_key=True)
    date_bucket = columns.Date(primary_key=True)
    total_debit = columns.Decimal(default=0)
    total_credit = columns.Decimal(default=0)
    transaction_count = columns.Integer(default=0)

    class Meta:
        get_pk_field = 'account_id'
        db_table = 'daily_summary'