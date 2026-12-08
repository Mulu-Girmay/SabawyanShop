import { createBrowserRouter, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AuthLayout from '../layouts/AuthLayout';
import AccountLayout from '../layouts/AccountLayout';
import SellerLayout from '../layouts/SellerLayout';
import AdminLayout from '../layouts/AdminLayout';
import RequireAuth from './RequireAuth';
import RequireRole from './RequireRole';
import RequireGuest from './RequireGuest';

const page = (loader) => async () => {
  const mod = await loader();
  return { Component: mod.default || mod.Component };
};

export const router = createBrowserRouter([
  // Public (Phase 1 + Support reference)
  {
    element: <PublicLayout />,
    children: [
      { path: '/', lazy: page(() => import('../../features/catalog/pages/HomePage')) },
      { path: '/shop', lazy: page(() => import('../../features/catalog/pages/CatalogPage')) },
      { path: '/collections/:slug', lazy: page(() => import('../../features/catalog/pages/CollectionPage')) },
      { path: '/listings/:id', lazy: page(() => import('../../features/catalog/pages/ListingDetailPage')) },
      { path: '/sellers/:id', lazy: page(() => import('../../features/catalog/pages/SellerShopPage')) },
      { path: '/how-it-works', lazy: page(() => import('../../features/catalog/pages/HowItWorksPage')) },
      { path: '/help/:slug', lazy: page(() => import('../../features/catalog/pages/HelpPage')) },
      { path: '/support', lazy: page(() => import('../../features/catalog/pages/SupportPage')) },
      { path: '/404', lazy: page(() => import('../../features/catalog/pages/NotFoundPage')) },
    ],
  },

  // Authentication (Phase 1 — redirect away if already logged in)
  {
    element: <RequireGuest><AuthLayout /></RequireGuest>,
    children: [
      { path: '/login', lazy: page(() => import('../../features/auth/pages/LoginPage')) },
      { path: '/register', lazy: page(() => import('../../features/auth/pages/RegisterPage')) },
      { path: '/verify', lazy: page(() => import('../../features/auth/pages/VerifyOtpPage')) },
      { path: '/forgot-password', lazy: page(() => import('../../features/auth/pages/ForgotPasswordPage')) },
      { path: '/reset-password', lazy: page(() => import('../../features/auth/pages/ResetPasswordPage')) },
    ],
  },

  // Buyer and renter account (buyers only — sellers and admins use separate buyer accounts)
  {
    element: <RequireAuth><RequireRole role="buyer"><AccountLayout /></RequireRole></RequireAuth>,
    children: [
      { path: '/account/profile', lazy: page(() => import('../../features/account/pages/ProfilePage')) },
      { path: '/seller/apply', lazy: page(() => import('../../features/seller/pages/ApplicationPage')) },
      { path: '/cart', lazy: page(() => import('../../features/cart/pages/CartPage')) },
      { path: '/checkout', lazy: page(() => import('../../features/cart/pages/CheckoutPage')) },
      { path: '/account/orders', lazy: page(() => import('../../features/orders/pages/MyOrdersPage')) },
      { path: '/account/orders/:id', lazy: page(() => import('../../features/orders/pages/OrderDetailPage')) },
      { path: '/account/orders/:id/payment', lazy: page(() => import('../../features/orders/pages/PaymentInstructionsPage')) },
      { path: '/messages/:conversationId?', lazy: page(() => import('../../features/chat/pages/MessagesPage')) },
      { path: '/account/wishlist', lazy: page(() => import('../../features/account/pages/WishlistPage')) },
      { path: '/notifications', lazy: page(() => import('../../features/notifications/pages/NotificationsPage')) },
      { path: '/listings/:id/rent', lazy: page(() => import('../../features/rentals/pages/BookRentalPage')) },
      { path: '/account/rentals', lazy: page(() => import('../../features/rentals/pages/MyRentalsPage')) },
      { path: '/account/rentals/:id', lazy: page(() => import('../../features/rentals/pages/RentalDetailPage')) },
      { path: '/custom/new', lazy: page(() => import('../../features/custom-orders/pages/NewCustomRequestPage')) },
      { path: '/account/custom', lazy: page(() => import('../../features/custom-orders/pages/MyCustomRequestsPage')) },
      { path: '/account/custom/:id', lazy: page(() => import('../../features/custom-orders/pages/CustomRequestDetailPage')) },
      { path: '/account/disputes', lazy: page(() => import('../../features/disputes/pages/MyDisputesPage')) },
      { path: '/account/disputes/:id', lazy: page(() => import('../../features/disputes/pages/DisputeDetailPage')) },
    ],
  },

  // Seller (Phase 1 — approved seller role)
  {
    element: <RequireAuth><RequireRole role="seller"><SellerLayout /></RequireRole></RequireAuth>,
    children: [
      { path: '/seller', lazy: page(() => import('../../features/seller/pages/DashboardPage')) },
      { path: '/seller/listings', lazy: page(() => import('../../features/seller/pages/ListingsPage')) },
      { path: '/seller/listings/new', lazy: page(() => import('../../features/seller/pages/ListingFormPage')) },
      { path: '/seller/listings/:id/edit', lazy: page(() => import('../../features/seller/pages/ListingFormPage')) },
      { path: '/seller/listings/:id/availability', lazy: page(() => import('../../features/seller/pages/AvailabilityPage')) },
      { path: '/seller/settings', lazy: page(() => import('../../features/seller/pages/ShopSettingsPage')) },
      { path: '/seller/orders', lazy: page(() => import('../../features/seller/pages/SellerOrdersPage')) },
      { path: '/seller/orders/:id', lazy: page(() => import('../../features/seller/pages/SellerOrderDetailPage')) },
      { path: '/seller/fees', lazy: page(() => import('../../features/seller/pages/FeeLedgerPage')) },
      { path: '/seller/rentals', lazy: page(() => import('../../features/seller/pages/SellerRentalsPage')) },
      { path: '/seller/rentals/:id', lazy: page(() => import('../../features/seller/pages/SellerRentalDetailPage')) },
      { path: '/seller/custom', lazy: page(() => import('../../features/seller/pages/SellerCustomRequestsPage')) },
      { path: '/seller/custom/:id', lazy: page(() => import('../../features/seller/pages/SellerCustomRequestDetailPage')) },
      { path: '/seller/contacts', lazy: page(() => import('../../features/seller/pages/ContactsPage')) },
      { path: '/seller/reviews', lazy: page(() => import('../../features/seller/pages/ReviewsPage')) },
      { path: '/seller/messages/:conversationId?', lazy: page(() => import('../../features/chat/pages/MessagesPage')) },
      { path: '/seller/notifications', lazy: page(() => import('../../features/notifications/pages/NotificationsPage')) },
      { path: '/seller/disputes', lazy: page(() => import('../../features/disputes/pages/MyDisputesPage')) },
      { path: '/seller/disputes/:id', lazy: page(() => import('../../features/disputes/pages/DisputeDetailPage')) },
    ],
  },

  // Admin (Phase 1 & 2 — admin role + 2FA verified)
  {
    element: <RequireAuth><RequireRole role="admin"><AdminLayout /></RequireRole></RequireAuth>,
    children: [
      { path: '/admin', lazy: page(() => import('../../features/admin/pages/DashboardPage')) },
      { path: '/admin/users', lazy: page(() => import('../../features/admin/pages/UsersPage')) },
      { path: '/admin/users/:id', lazy: page(() => import('../../features/admin/pages/UserDetailPage')) },
      { path: '/admin/applications', lazy: page(() => import('../../features/admin/pages/SellerApplicationsPage')) },
      { path: '/admin/sellers', lazy: page(() => import('../../features/admin/pages/SellersPage')) },
      { path: '/admin/sellers/:id', lazy: page(() => import('../../features/admin/pages/SellerDetailPage')) },
      { path: '/admin/listings', lazy: page(() => import('../../features/admin/pages/ListingsPage')) },
      { path: '/admin/categories', lazy: page(() => import('../../features/admin/pages/CategoriesPage')) },
      { path: '/admin/orders', lazy: page(() => import('../../features/admin/pages/OrdersPage')) },
      { path: '/admin/finance', lazy: page(() => import('../../features/admin/pages/FinancePage')) },
      { path: '/admin/settings', lazy: page(() => import('../../features/admin/pages/SettingsPage')) },
      { path: '/admin/rentals', lazy: page(() => import('../../features/admin/pages/RentalsPage')) },
      { path: '/admin/custom', lazy: page(() => import('../../features/admin/pages/CustomOrdersPage')) },
      { path: '/admin/disputes', lazy: page(() => import('../../features/admin/pages/DisputesPage')) },
      { path: '/admin/disputes/:id', lazy: page(() => import('../../features/admin/pages/DisputeDetailPage')) },
      { path: '/admin/messages/:conversationId?', lazy: page(() => import('../../features/chat/pages/MessagesPage')) },
      { path: '/admin/notifications', lazy: page(() => import('../../features/notifications/pages/NotificationsPage')) },
      { path: '/admin/reports', lazy: page(() => import('../../features/admin/pages/ReportsPage')) },
      { path: '/admin/content', lazy: page(() => import('../../features/admin/pages/ContentPage')) },
      { path: '/admin/audit', lazy: page(() => import('../../features/admin/pages/AuditPage')) },
      { path: '/admin/staff', lazy: page(() => import('../../features/admin/pages/StaffPage')) },
    ],
  },

  { path: '*', element: <Navigate to="/404" replace /> },
]);
