from rest_framework import serializers
import uuid

class UserSerializer(serializers.Serializer):
    user_id = serializers.UUIDField(default=uuid.uuid4)
    username = serializers.CharField(max_length=255)
    email = serializers.EmailField()
    password_hash = serializers.CharField(max_length=255)
    full_name = serializers.CharField(max_length=255)
    created_at = serializers.DateTimeField(required=False)

class AccountSerializer(serializers.Serializer):
    account_id = serializers.UUIDField(default=uuid.uuid4)
    user_id = serializers.UUIDField()
    account_number = serializers.CharField(max_length=255)
    account_type = serializers.CharField(max_length=100)
    balance = serializers.DecimalField(max_digits=15, decimal_places=2)
    currency = serializers.CharField(max_length=10, default='TND')
    created_at = serializers.DateTimeField(required=False)

class TransactionSerializer(serializers.Serializer):
    transaction_id = serializers.UUIDField(default=uuid.uuid4)
    account_id = serializers.UUIDField()
    transaction_date = serializers.DateTimeField(required=False)
    transaction_type = serializers.CharField(max_length=100)
    amount = serializers.DecimalField(max_digits=15, decimal_places=2)
    description = serializers.CharField(max_length=500, required=False, allow_blank=True)
    status = serializers.CharField(max_length=50, default='VALIDEE')

class DailySummarySerializer(serializers.Serializer):
    account_id = serializers.UUIDField()
    date_bucket = serializers.DateField()
    total_debit = serializers.DecimalField(max_digits=15, decimal_places=2, default=0)
    total_credit = serializers.DecimalField(max_digits=15, decimal_places=2, default=0)
    transaction_count = serializers.IntegerField(default=0)