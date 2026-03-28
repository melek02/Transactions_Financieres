from rest_framework import viewsets, status
from rest_framework.response import Response
from .models import Users, Accounts, Transactions, DailySummary
from .serializers import UserSerializer, AccountSerializer, TransactionSerializer, DailySummarySerializer
import uuid


class UserViewSet(viewsets.ViewSet):
    def list(self, request):
        users = list(Users.objects.all())
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)

    def create(self, request):
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            data = serializer.validated_data
            data['user_id'] = uuid.uuid4()  # forcer un UUID fixe
            Users.create(**data)
            return Response(UserSerializer(data).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def retrieve(self, request, pk=None):
        try:
            user = Users.objects.get(user_id=pk)
            return Response(UserSerializer(user).data)
        except Exception:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    def update(self, request, pk=None):
        try:
            user = Users.objects.get(user_id=pk)
            serializer = UserSerializer(data=request.data)
            if serializer.is_valid():
                data = serializer.validated_data
                data.pop('user_id', None)  # ne pas écraser le PK
                for key, value in data.items():
                    setattr(user, key, value)
                user.save()
                return Response(UserSerializer(user).data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    def destroy(self, request, pk=None):
        try:
            user = Users.objects.get(user_id=pk)
            user.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)


class AccountViewSet(viewsets.ViewSet):
    def list(self, request):
        accounts = list(Accounts.objects.all())
        return Response(AccountSerializer(accounts, many=True).data)

    def create(self, request):
        serializer = AccountSerializer(data=request.data)
        if serializer.is_valid():
            data = serializer.validated_data
            data['account_id'] = uuid.uuid4()
            Accounts.create(**data)
            return Response(AccountSerializer(data).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def retrieve(self, request, pk=None):
        try:
            account = Accounts.objects.get(account_id=pk)
            return Response(AccountSerializer(account).data)
        except Exception:
            return Response({'error': 'Account not found'}, status=status.HTTP_404_NOT_FOUND)

    def update(self, request, pk=None):
        try:
            account = Accounts.objects.get(account_id=pk)
            serializer = AccountSerializer(data=request.data)
            if serializer.is_valid():
                data = serializer.validated_data
                data.pop('account_id', None)
                for key, value in data.items():
                    setattr(account, key, value)
                account.save()
                return Response(AccountSerializer(account).data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'error': 'Account not found'}, status=status.HTTP_404_NOT_FOUND)

    def destroy(self, request, pk=None):
        try:
            account = Accounts.objects.get(account_id=pk)
            account.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception:
            return Response({'error': 'Account not found'}, status=status.HTTP_404_NOT_FOUND)


class TransactionViewSet(viewsets.ViewSet):
    def list(self, request):
        transactions = list(Transactions.objects.all())
        return Response(TransactionSerializer(transactions, many=True).data)

    def create(self, request):
        serializer = TransactionSerializer(data=request.data)
        if serializer.is_valid():
            data = serializer.validated_data
            data['transaction_id'] = uuid.uuid4()
            Transactions.create(**data)
            return Response(TransactionSerializer(data).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def retrieve(self, request, pk=None):
        try:
            transaction = Transactions.objects.filter(
                transaction_id=pk
            ).allow_filtering().first()
            if not transaction:
                return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)
            return Response(TransactionSerializer(transaction).data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, pk=None):
        try:
            transaction = Transactions.objects.filter(
                transaction_id=pk
            ).allow_filtering().first()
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
            transaction = Transactions.objects.filter(
                transaction_id=pk
            ).allow_filtering().first()
            if not transaction:
                return Response({'error': 'Transaction not found'}, status=status.HTTP_404_NOT_FOUND)
            transaction.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        

class DailySummaryViewSet(viewsets.ViewSet):
    def list(self, request):
        try:
            summaries = list(DailySummary.objects.all())
            # Convertir date_bucket en string pour éviter l'erreur de sérialisation
            result = []
            for s in summaries:
                result.append({
                    'account_id': str(s.account_id),
                    'date_bucket': str(s.date_bucket),
                    'total_debit': str(s.total_debit),
                    'total_credit': str(s.total_credit),
                    'transaction_count': s.transaction_count,
                })
            return Response(result)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def create(self, request):
        serializer = DailySummarySerializer(data=request.data)
        if serializer.is_valid():
            data = serializer.validated_data
            DailySummary.create(**data)
            return Response(DailySummarySerializer(data).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def retrieve(self, request, pk=None):
        try:
            summary = DailySummary.objects.filter(account_id=pk).allow_filtering().first()
            if not summary:
                return Response({'error': 'Summary not found'}, status=status.HTTP_404_NOT_FOUND)
            return Response({
                'account_id': str(summary.account_id),
                'date_bucket': str(summary.date_bucket),
                'total_debit': str(summary.total_debit),
                'total_credit': str(summary.total_credit),
                'transaction_count': summary.transaction_count,
            })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, pk=None):
        try:
            summary = DailySummary.objects.filter(account_id=pk).allow_filtering().first()
            if not summary:
                return Response({'error': 'Summary not found'}, status=status.HTTP_404_NOT_FOUND)
            serializer = DailySummarySerializer(data=request.data)
            if serializer.is_valid():
                data = serializer.validated_data
                data.pop('account_id', None)
                for key, value in data.items():
                    setattr(summary, key, value)
                summary.save()
                return Response({
                    'account_id': str(summary.account_id),
                    'date_bucket': str(summary.date_bucket),
                    'total_debit': str(summary.total_debit),
                    'total_credit': str(summary.total_credit),
                    'transaction_count': summary.transaction_count,
                })
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, pk=None):
        try:
            summary = DailySummary.objects.filter(account_id=pk).allow_filtering().first()
            if not summary:
                return Response({'error': 'Summary not found'}, status=status.HTTP_404_NOT_FOUND)
            summary.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)