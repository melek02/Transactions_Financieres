from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Users, Accounts, Transactions, TransactionType
from .serializers import UserSerializer, AccountSerializer, TransactionSerializer
import uuid
from datetime import datetime
from decimal import Decimal
from rest_framework.decorators import api_view, permission_classes


class UserViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        users = list(Users.objects.all())
        return Response(UserSerializer(users, many=True).data)


class AccountViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        try:
            if request.user.is_staff:
                accounts = list(Accounts.objects.all().allow_filtering())
                return Response(AccountSerializer(accounts, many=True).data)
            
            cin = request.user.username
            cass_user = Users.objects.filter(cin=cin).allow_filtering().first()
            if not cass_user:
                return Response([])
            accounts = list(Accounts.objects.filter(user_id=cass_user.user_id).allow_filtering())
            return Response(AccountSerializer(accounts, many=True).data)
        except:
            return Response([])

    def create(self, request):
        # Force account to belong to current user (security)
        serializer = AccountSerializer(data=request.data)
        if serializer.is_valid():
            cin = request.user.username
            cass_user = Users.objects.filter(cin=cin).allow_filtering().first()
            if not cass_user:
                return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
            
            data = serializer.validated_data
            data['account_id'] = uuid.uuid4()
            data['user_id'] = cass_user.user_id
            account = Accounts.create(**data)
            return Response(AccountSerializer(account).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TransactionViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        try:
            if request.user.is_staff:
                transactions = list(Transactions.objects.all().allow_filtering())
                return Response(TransactionSerializer(transactions, many=True).data)
            
            cin = request.user.username
            cass_user = Users.objects.filter(cin=cin).allow_filtering().first()
            if not cass_user:
                return Response([])
            accounts = list(Accounts.objects.filter(user_id=cass_user.user_id).allow_filtering())
            if not accounts:
                return Response([])
            user_account_id = accounts[0].account_id
            transactions = list(Transactions.objects.filter(account_id=user_account_id).allow_filtering())
            return Response(TransactionSerializer(transactions, many=True).data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def create(self, request):
        serializer = TransactionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data.copy()
        source_id = data['source_account_id']
        dest_id   = data.get('destination_account_id')
        amount    = Decimal(data['amount'])
        tx_type   = data['transaction_type']

        try:
            cin = request.user.username
            cass_user = Users.objects.filter(cin=cin).allow_filtering().first()
            if not cass_user:
                return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

            # Security: ensure source account belongs to current user
            source_acc = Accounts.objects.get(account_id=source_id)
            if source_acc.user_id != cass_user.user_id:
                return Response({'error': 'You can only use your own account'}, status=status.HTTP_403_FORBIDDEN)

            # Balance check + update source
            if tx_type in (TransactionType.DEBIT, TransactionType.TRANSFER):
                if source_acc.balance < amount:
                    return Response({'error': 'Insufficient balance'}, status=status.HTTP_400_BAD_REQUEST)
                source_acc.balance -= amount
            else:  # CREDIT
                source_acc.balance += amount
            source_acc.save()

            # TRANSFER → update receiver + create mirrored CREDIT
            if tx_type == TransactionType.TRANSFER and source_id != dest_id:
                dest_acc = Accounts.objects.get(account_id=dest_id)
                dest_acc.balance += amount
                dest_acc.save()

                mirrored = {
                    'account_id': dest_id,
                    'transaction_id': uuid.uuid4(),
                    'source_account_id': source_id,
                    'destination_account_id': dest_id,
                    'transaction_type': TransactionType.CREDIT,
                    'amount': amount,
                    'description': (data.get('description') or '') + f" (Transfer from {source_acc.rib})",
                    'status': data.get('status', 'VALIDEE'),
                    'transaction_date': datetime.now(),
                }
                Transactions.create(**mirrored)

            # Create main transaction
            data['transaction_id'] = uuid.uuid4()
            data['transaction_date'] = datetime.now()
            transaction = Transactions.create(**data)

            return Response(TransactionSerializer(transaction).data, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # retrieve, update, destroy stay the same (with allow_filtering)
    def retrieve(self, request, pk=None):
        try:
            transaction = Transactions.objects.filter(transaction_id=pk).allow_filtering().first()
            if not transaction:
                return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)
            return Response(TransactionSerializer(transaction).data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, pk=None):
        try:
            transaction = Transactions.objects.filter(transaction_id=pk).allow_filtering().first()
            if not transaction:
                return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)
            serializer = TransactionSerializer(data=request.data)
            if serializer.is_valid():
                data = serializer.validated_data
                data.pop('transaction_id', None)
                data.pop('account_id', None)
                for key, value in data.items():
                    setattr(transaction, key, value)
                transaction.save()
                return Response(TransactionSerializer(transaction).data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, pk=None):
        try:
            transaction = Transactions.objects.filter(transaction_id=pk).allow_filtering().first()
            if not transaction:
                return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)
            transaction.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def find_account_by_phone(request):
    phone_number = request.query_params.get('phone_number', '').strip()
    if not phone_number:
        return Response({'error': 'phone_number is required.'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        user = Users.objects.filter(phone_number=phone_number).allow_filtering().first()
        if not user:
            return Response({'error': 'No account found with this phone number.'}, status=status.HTTP_404_NOT_FOUND)
        account = Accounts.objects.filter(user_id=user.user_id).allow_filtering().first()
        if not account:
            return Response({'error': 'No account found with this phone number.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'account_id': str(account.account_id)})
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)