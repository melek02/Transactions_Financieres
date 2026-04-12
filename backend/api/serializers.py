from rest_framework import serializers
import uuid


class UserSerializer(serializers.Serializer):
    user_id      = serializers.UUIDField(default=uuid.uuid4)
    cin          = serializers.CharField(max_length=255)
    email        = serializers.EmailField()
    phone_number = serializers.CharField(max_length=20)
    password     = serializers.CharField(max_length=255)
    created_at   = serializers.DateTimeField(required=False)


class AccountSerializer(serializers.Serializer):
    account_id = serializers.UUIDField(default=uuid.uuid4)
    user_id    = serializers.UUIDField()
    rib        = serializers.CharField(max_length=255)
    balance    = serializers.DecimalField(max_digits=15, decimal_places=2)
    created_at = serializers.DateTimeField(required=False)


class TransactionSerializer(serializers.Serializer):
    account_id             = serializers.UUIDField()
    transaction_id         = serializers.UUIDField(default=uuid.uuid4)
    source_account_id      = serializers.UUIDField(required=False, allow_null=True)
    destination_account_id = serializers.UUIDField(required=False, allow_null=True)
    transaction_type       = serializers.CharField(max_length=100)
    amount                 = serializers.DecimalField(max_digits=15, decimal_places=2)
    transaction_date       = serializers.DateTimeField(required=False)
    description            = serializers.CharField(max_length=500, required=False, allow_blank=True)
    status                 = serializers.CharField(max_length=50, default='VALIDEE')