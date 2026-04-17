from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import UserViewSet, AccountViewSet, TransactionViewSet, find_account_by_phone
from .auth_views import RegisterView, LoginView, LogoutView, RefreshTokenView, MeView, ForgotPasswordView, ResetPasswordView   # ← ADD THIS

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'accounts', AccountViewSet, basename='account')
router.register(r'transactions', TransactionViewSet, basename='transaction')

urlpatterns = [
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/',    LoginView.as_view(),    name='auth-login'),
    path('auth/logout/',   LogoutView.as_view(),   name='auth-logout'),
    path('auth/refresh/',  RefreshTokenView.as_view(), name='auth-refresh'),
    path('auth/me/',       MeView.as_view(),       name='auth-me'),
    
    # NEW
    path('auth/forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot'),
    path('auth/reset-password/',  ResetPasswordView.as_view(),  name='auth-reset'),
    
    path('accounts/find-by-phone/', find_account_by_phone),
    path('', include(router.urls)),
]