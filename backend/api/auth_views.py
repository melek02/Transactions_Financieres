# api/auth_views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from .models import Users, Accounts
import uuid
from datetime import datetime
from decimal import Decimal
import random


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        cin          = request.data.get('cin', '').strip()
        email        = request.data.get('email', '').strip()
        phone_number = request.data.get('phone_number', '').strip()
        password     = request.data.get('password', '').strip()

        # Validation
        errors = {}
        if not cin:
            errors['cin'] = ['CIN is required.']
        if not email:
            errors['email'] = ['Email is required.']
        if not phone_number:
            errors['phone_number'] = ['Phone number is required.']
        if not password or len(password) < 6:
            errors['password'] = ['Password must be at least 6 characters.']
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        # Check uniqueness
        if User.objects.filter(username=cin).exists():
            return Response({'cin': ['This CIN is already registered.']}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email=email).exists():
            return Response({'email': ['This email is already used.']}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Create Django user (password is automatically hashed)
        django_user = User.objects.create_user(
            username=cin,
            email=email,
            password=password,
        )
        django_user.first_name = phone_number
        django_user.save()

        # 2. Create Cassandra User with HASHED password (FIXED)
        cassandra_user = Users.create(
            user_id=uuid.uuid4(),
            cin=cin,
            email=email,
            phone_number=phone_number,
            password=django_user.password,          # ← HASHED (same as SQLite)
            created_at=datetime.now()
        )

        # 3. Auto-create bank account
        rib = f"TN59{random.randint(1000000000000000, 9999999999999999):016d}TX"
        account = Accounts.create(
            account_id=uuid.uuid4(),
            user_id=cassandra_user.user_id,
            rib=rib,
            balance=Decimal('10000.00'),
            created_at=datetime.now()
        )

        refresh = RefreshToken.for_user(django_user)

        return Response({
            'message': 'Account created successfully. Bank account automatically created.',
            'user': {
                'id': django_user.id,
                'cin': django_user.username,
                'email': django_user.email,
                'phone_number': django_user.first_name,
            },
            'tokens': {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            }
        }, status=status.HTTP_201_CREATED)


# ==================== The rest stays exactly the same ====================
class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        cin      = request.data.get('cin', '').strip()
        password = request.data.get('password', '').strip()

        if not cin or not password:
            return Response({'error': 'CIN and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(username=cin, password=password)
        if user is None:
            return Response({'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_active:
            return Response({'error': 'This account is disabled.'}, status=status.HTTP_403_FORBIDDEN)

        refresh = RefreshToken.for_user(user)

        return Response({
            'message': 'Login successful.',
            'user': {
                'id': user.id,
                'cin': user.username,
                'email': user.email,
                'phone_number': user.first_name,
            },
            'tokens': {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            }
        }, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'Refresh token required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)
        except TokenError:
            return Response({'error': 'Invalid or expired token.'}, status=status.HTTP_400_BAD_REQUEST)


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'Refresh token required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
            return Response({'access': str(token.access_token)}, status=status.HTTP_200_OK)
        except TokenError:
            return Response({'error': 'Invalid or expired refresh token.'}, status=status.HTTP_401_UNAUTHORIZED)


class MeView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        user = request.user
        return Response({
            'id': user.id,
            'cin': user.username,
            'email': user.email,
            'phone_number': user.first_name,
            'is_staff': user.is_staff,
            'date_joined': user.date_joined,
        })
        

# ==================== NEW: Forgot & Reset Password ====================
class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        cin = request.data.get('cin', '').strip()
        if not cin:
            return Response({'error': 'CIN is required.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(username=cin).first()
        if not user:
            return Response({'error': 'No account found with this CIN.'}, status=status.HTTP_404_NOT_FOUND)

        # Demo token (in real project this would be emailed)
        reset_token = str(uuid.uuid4())

        return Response({
            'message': 'Un lien de réinitialisation a été envoyé à votre email (mode démo)',
            'reset_token': reset_token,
            'cin': cin,
            'note': 'Copiez le token et utilisez-le sur la page de réinitialisation'
        }, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        cin = request.data.get('cin', '').strip()
        token = request.data.get('token', '').strip()
        new_password = request.data.get('new_password', '').strip()

        if not cin or not token or not new_password or len(new_password) < 6:
            return Response({'error': 'CIN, token and new password (min 6 chars) are required.'}, 
                          status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(username=cin).first()
        if not user:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Update Django password (automatically hashed)
        user.set_password(new_password)
        user.save()

        # Update Cassandra with the new hashed password
        try:
            cass_user = Users.objects.filter(cin=cin).allow_filtering().first()
            if cass_user:
                cass_user.password = user.password
                cass_user.save()
        except:
            pass  # non-blocking

        return Response({
            'message': 'Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.'
        }, status=status.HTTP_200_OK)