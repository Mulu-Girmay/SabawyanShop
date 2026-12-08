import { createBrowserRouter, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AuthLayout from '../layouts/AuthLayout';
import AccountLayout from '../layouts/AccountLayout';
import SellerLayout from '../layouts/SellerLayout';
import AdminLayout from '../layouts/AdminLayout';
import RequireAuth from './RequireAuth';
import RequireRole from './RequireRole';
import RequireGuest from './RequireGuest';

export const router = createBrowserRouter([
  // ── Public ────────────────────────────────────────────────────────────────
  {
    element: <PublicLayout />,
    children: [
      { path: '/',                  lazy: () => import('../../features/catalog/pages/HomePage') },
      { path: '/shop',              lazy: () => import('../../features/catalog/pages/CatalogPage') },
      { path: '/collections/:slug', lazy: () => import('../../features/catalog/pages/CollectionPage') },
      { path: '/listings/:id',      lazy: () => import('../../features/catalog/pages/ListingDetailPage') },
      { path: '/sellers/:id',       lazy: () => import('../../features/catalog/pages/SellerShopPage') },
      { path: '/how-it-works',      lazy: () => import('../../features/catalog/pages/HowItWorksPage') },
      { path: '/help/:slug',        lazy: () => import('../../features/catalog/pages/HelpPage') },
      { path: '/support',           lazy: () => import('../../features/catalog/pages/SupportPage') },
      { path: '/404',               lazy: () => import('../../features/catalog/pages/NotFoundPage') },
    ],
  },

  // ── Auth (redirect away if already logged in) ──────────────────────────
  {
    element: <RequireGuest><AuthLayout /></RequireGuest>,
    children: [
      { path: '/login',          lazy: () => import('../../features/auth/pages/LoginPage') },
      { path: '/register',       lazy: () => import('../../features/auth/pages/RegisterPage') },
      { path: '/verify',         lazy: () => import('../../features/auth/pages/VerifyOtpPage') },
      { path: '/forgot-password',lazy: () => import('../../features/auth/pages/ForgotPasswordPage') },
      { path: '/reset-password', lazy: () => import('../../features/auth/pages/ResetPasswordPage') },
    ],
  },

  // ── Buyer / Renter account ─────────────────────────────────────────────
  {
    element: <RequireAuth><AccountLayout /></RequireAuth>,
    children: [
      { path: '/cart',                          lazy: () => import('../../features/cart/pages/CartPage') },
      { path: '/checkout',                      lazy: () => import('../../features/cart/pages/CheckoutPage') },
      { path: '/account/orders',                lazy: () => import('../../features/orders/pages/MyOrdersPage') },
      { path: '/account/orders/:id',            lazy: () => import('../../features/orders/pages/OrderDetailPage') },
      { path: '/account/orders/:id/payment',    lazy: () => import('../../features/orders/pages/PaymentInstructionsPage') },
      { path: '/messages/:conversationId?',     lazy: () => import('../../features/chat/pages/MessagesPage') },
      { path: '/account/wishlist',              lazy: () => import('../../features/account/pages/WishlistPage') },
      { path: '/notifications',                 lazy: () => import('../../features/notifications/pages/NotificationsPage') },
      { path: '/account/profile',               lazy: () => import('../../features/account/pages/ProfilePage') },
      { path: '/listings/:id/rent',             lazy: () => import('../../features/rentals/pages/BookRentalPage') },
      { path: '/account/rentals',               lazy: () => import('../../features/rentals/pages/MyRentalsPage') },
      { path: '/account/rentals/:id',           lazy: () => import('../../features/rentals/pages/RentalDetailPage') },
      { path: '/custom/new',                    lazy: () => import('../../features/custom-orders/pages/NewCustomRequestPage') },
      { path: '/account/custom',                lazy: () => import('../../features/custom-orders/pages/MyCustomRequestsPage') },
      { path: '/account/custom/:id',            lazy: () => import('../../features/custom-orders/pages/CustomRequestDetailPage') },
      { path: '/account/disputes',              lazy: () => import('../../features/disputes/pages/MyDisputesPage') },
      { path: '/account/disputes/:id',          lazy: () => import('../../features/disputes/pages/DisputeDetailPage') },
    ],
  },

  // ── Seller ─────────────────────────────────────────────────────────────
  {
    element: <RequireAuth><RequireRole role="seller"><SellerLayout /></RequireRole></RequireAuth>,
    children: [
      { path: '/seller/apply',              lazy: () => import('../../features/seller/pages/ApplicationPage') },
      { path: '/seller',                    lazy: () => import('../../features/seller/pages/DashboardPage') },
      { path: '/seller/listings',           lazy: () => import('../../features/seller/pages/ListingsPage') },
      { path: '/seller/listings/new',       lazy: () => import('../../features/seller/pages/ListingFormPage') },
      { path: '/seller/listings/:id/edit',  lazy: () => import('../../features/seller/pages/ListingFormPage') },
      { path: '/seller/settings',           lazy: () => import('../../features/seller/pages/ShopSettingsPage') },
      { path: '/seller/orders',             lazy: () => import('../../features/seller/pages/SellerOrdersPage') },
      { path: '/seller/orders/:id',         lazy: () => import('../../features/seller/pages/SellerOrderDetailPage') },
      { path: '/seller/fees',               lazy: () => import('../../features/seller/pages/FeeLedgerPage') },
      { path: '/seller/listings/:id/availability', lazy: () => import('../../features/seller/pages/AvailabilityPage') },
      { path: '/seller/rentals',            lazy: () => import('../../features/seller/pages/SellerRentalsPage') },
      { path: '/seller/rentals/:id',        lazy: () => import('../../features/seller/pages/SellerRentalDetailPage') },
      { path: '/seller/custom',             lazy: () => import('../../features/seller/pages/SellerCustomRequestsPage') },
      { path: '/seller/custom/:id',         lazy: () => import('../../features/seller/pages/SellerCustomRequestDetailPage') },
      { path: '/seller/contacts',           lazy: () => import('../../features/seller/pages/ContactsPage') },
      { path: '/seller/reviews',            lazy: () => import('../../features/seller/pages/SellerReviewsPage') },
    ],
  },

  // ── Admin ──────────────────────────────────────────────────────────────
  {
    element: <RequireAuth><RequireRole role="admin"><AdminLayout /></RequireRole></RequireAuth>,
    children: [
      { path: '/admin',                lazy: () => import('../../features/admin/pages/DashboardPage') },
      { path: '/admin/users',          lazy: () => import('../../features/admin/pages/UsersPage') },
      { path: '/admin/users/:id',      lazy: () => import('../../features/admin/pages/UserDetailPage') },
      { path: '/admin/applications',   lazy: () => import('../../features/admin/pages/SellerApplicationsPage') },
      { path: '/admin/sellers',        lazy: () => import('../../features/admin/pages/SellersPage') },
      { path: '/admin/sellers/:id',    lazy: () => import('../../features/admin/pages/SellerDetailPage') },
      { path: '/admin/listings',       lazy: () => import('../../features/admin/pages/ListingsPage') },
      { path: '/admin/categories',     lazy: () => import('../../features/admin/pages/CategoriesPage') },
      { path: '/admin/orders',         lazy: () => import('../../features/admin/pages/OrdersPage') },
      { path: '/admin/finance',        lazy: () => import('../../features/admin/pages/FinancePage') },
      { path: '/admin/settings',       lazy: () => import('../../features/admin/pages/SettingsPage') },
      { path: '/admin/rentals',        lazy: () => import('../../features/admin/pages/RentalsPage') },
      { path: '/admin/custom',         lazy: () => import('../../features/admin/pages/CustomOrdersPage') },
      { path: '/admin/disputes',       lazy: () => import('../../features/admin/pages/DisputesPage') },
      { path: '/admin/disputes/:id',   lazy: () => import('../../features/admin/pages/DisputeDetailPage') },
      { path: '/admin/reports',        lazy: () => import('../../features/admin/pages/ReportsPage') },
      { path: '/admin/content',        lazy: () => import('../../features/admin/pages/ContentPage') },
      { path: '/admin/audit',          lazy: () => import('../../features/admin/pages/AuditPage') },
      { path: '/admin/staff',          lazy: () => import('../../features/admin/pages/StaffPage') },
    ],
  },

  { path: '*', element: <Navigate to="/404" replace /> },
]);
