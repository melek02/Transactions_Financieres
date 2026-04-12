# api/auth_views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth.models import User
from django.contrib.auth import authenticate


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
        if not password:
            errors['password'] = ['Password is required.']
        elif len(password) < 6:
            errors['password'] = ['Password must be at least 6 characters.']
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        # CIN used as username (unique identifier)
        if User.objects.filter(username=cin).exists():
            return Response({'cin': ['This CIN is already registered.']}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email=email).exists():
            return Response({'email': ['This email is already used.']}, status=status.HTTP_400_BAD_REQUEST)

        # Create Django user (cin as username)
        user = User.objects.create_user(
            username=cin,
            email=email,
            password=password,
        )
        # Store phone in first_name field for simplicity
        user.first_name = phone_number
        user.save()

        refresh = RefreshToken.for_user(user)

        return Response({
            'message': 'Account created successfully.',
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
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        cin      = request.data.get('cin', '').strip()
        password = request.data.get('password', '').strip()

        if not cin or not password:
            return Response({'error': 'CIN and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

        # authenticate using cin as username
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