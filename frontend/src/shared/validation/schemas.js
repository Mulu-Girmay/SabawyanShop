import * as Yup from 'yup';

const phoneRegex = /^(\+?[1-9]\d{6,14}|0[79]\d{8})$/;

export const loginSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required('Enter your phone number, email, or username'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

export const registerSchema = Yup.object({
  fullName: Yup.string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name is too long')
    .required('Full name is required'),
  phone: Yup.string()
    .trim()
    .test('phone-or-email', 'Enter either a phone number or email address', function (val) {
      return Boolean(val || this.parent.email);
    })
    .test('valid-phone', 'Enter a valid Ethiopian or international phone number', (val) =>
      !val ? true : phoneRegex.test(val.replace(/[\s-]/g, '')),
    ),
  email: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .test('email-or-phone', 'Enter either an email address or phone number', function (val) {
      return Boolean(val || this.parent.phone);
    }),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  language: Yup.string().oneOf(['en', 'am', 'om', 'ti']).default('en'),
  preferredCurrency: Yup.string().oneOf(['ETB', 'USD', 'EUR', 'GBP']).default('ETB'),
});

export const verifyOtpSchema = Yup.object({
  phone: Yup.string()
    .trim()
    .matches(phoneRegex, 'Enter a valid phone number')
    .required('Phone number is required'),
  otp: Yup.string()
    .trim()
    .matches(/^\d{6}$/, 'Enter the 6-digit verification code')
    .required('Verification code is required'),
});

export const forgotPasswordSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required('Enter your registered email or phone number'),
});

export const resetPasswordSchema = Yup.object({
  token: Yup.string().trim().required('Reset token is missing from your link'),
  password: Yup.string()
    .min(6, 'New password must be at least 6 characters')
    .required('New password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords do not match')
    .required('Please confirm your new password'),
});

export const checkoutSchema = Yup.object({
  deliveryType: Yup.string().oneOf(['delivery', 'pickup', 'meetup']).required(),
  paymentMethod: Yup.string()
    .oneOf(['telebirr', 'bank_transfer', 'cash', 'remittance', 'other'])
    .required('Select how you will settle with the seller'),
  name: Yup.string().trim().min(2, 'Recipient name is required').required('Recipient name is required'),
  phone: Yup.string()
    .trim()
    .matches(phoneRegex, 'Enter a valid delivery phone number')
    .required('Phone number is required'),
  city: Yup.string().trim().required('City or town is required'),
  subCity: Yup.string().trim(),
  country: Yup.string().trim().required('Country is required'),
  landmark: Yup.string().trim(),
  notes: Yup.string().max(500, 'Order notes must be 500 characters or less'),
});

export const bookRentalSchema = Yup.object({
  startDate: Yup.string().required('Select a rental start date'),
  endDate: Yup.string()
    .required('Select a return date')
    .test('after-start', 'Return date must be on or after the start date', function (val) {
      if (!val || !this.parent.startDate) return true;
      return new Date(val) >= new Date(this.parent.startDate);
    }),
  deliveryType: Yup.string().oneOf(['pickup', 'delivery', 'meetup']).required(),
  deliveryArea: Yup.string().when('deliveryType', {
    is: 'delivery',
    then: (s) => s.trim().required('Delivery area or sub-city is required'),
    otherwise: (s) => s.trim(),
  }),
  recipientName: Yup.string().when('deliveryType', {
    is: 'delivery',
    then: (s) => s.trim().required('Recipient name is required for delivery'),
    otherwise: (s) => s.trim(),
  }),
  recipientPhone: Yup.string().when('deliveryType', {
    is: 'delivery',
    then: (s) =>
      s
        .trim()
        .matches(phoneRegex, 'Enter a valid phone number')
        .required('Delivery phone number is required'),
    otherwise: (s) => s.trim(),
  }),
  paymentMethod: Yup.string().oneOf(['telebirr', 'bank_transfer', 'cash', 'remittance', 'other']).required(),
});

export const customRequestSchema = Yup.object({
  sellerId: Yup.string().trim().required('Seller ID is required (open from a listing or shop)'),
  garmentType: Yup.string().trim().min(2, 'Specify the garment or item type').required('Garment type is required'),
  cultureOrStyle: Yup.string().trim().max(120),
  occasion: Yup.string().trim().max(120),
  fabricPreferences: Yup.string().trim().max(120),
  colorPreferences: Yup.string().trim().max(120),
  budgetMin: Yup.number()
    .transform((v, orig) => (orig === '' ? undefined : v))
    .min(0, 'Minimum budget cannot be negative')
    .nullable(),
  budgetMax: Yup.number()
    .transform((v, orig) => (orig === '' ? undefined : v))
    .min(0, 'Maximum budget cannot be negative')
    .test('gte-min', 'Maximum budget must be at least minimum budget', function (val) {
      const min = this.parent.budgetMin;
      if (val === undefined || val === null || min === undefined || min === null) return true;
      return val >= min;
    })
    .nullable(),
  notes: Yup.string().max(2000, 'Design notes must be 2000 characters or less'),
});

export const listingSchema = Yup.object({
  title: Yup.string().trim().min(3, 'Title must be at least 3 characters').max(200).required('Listing title is required'),
  titleAm: Yup.string().trim().max(200),
  description: Yup.string().trim().min(10, 'Description must be at least 10 characters').required('Description is required'),
  mode: Yup.string().oneOf(['sale', 'rent', 'both']).required(),
  price: Yup.number()
    .transform((v, orig) => (orig === '' ? 0 : v))
    .when('mode', {
      is: (m) => ['sale', 'both'].includes(m),
      then: (s) => s.moreThan(0, 'Sale price must be greater than 0 ETB').required('Sale price is required'),
      otherwise: (s) => s.min(0),
    }),
  quantity: Yup.number()
    .transform((v, orig) => (orig === '' ? 1 : v))
    .integer('Stock must be a whole number')
    .min(0, 'Stock cannot be negative')
    .required('Stock quantity is required'),
  dailyRate: Yup.number()
    .transform((v, orig) => (orig === '' ? 0 : v))
    .when('mode', {
      is: (m) => ['rent', 'both'].includes(m),
      then: (s) => s.moreThan(0, 'Daily rental rate must be greater than 0 ETB').required('Daily rate is required'),
      otherwise: (s) => s.min(0),
    }),
  deposit: Yup.number()
    .transform((v, orig) => (orig === '' ? 0 : v))
    .min(0, 'Deposit cannot be negative'),
  lateFeePerDay: Yup.number()
    .transform((v, orig) => (orig === '' ? 0 : v))
    .min(0, 'Late fee cannot be negative'),
});

export const sellerApplySchema = Yup.object({
  shopName: Yup.string().trim().min(2, 'Shop name must be at least 2 characters').max(80).required('Shop name is required'),
  applicantType: Yup.string().oneOf(['individual', 'business']).required(),
  specialty: Yup.string().trim().min(2, 'Share your cultural specialty').required('Cultural specialty is required'),
  faydaId: Yup.string()
    .trim()
    .test('fayda-or-national', 'Enter either your Fayda ID or National ID', function (val) {
      return Boolean(val || this.parent.nationalId);
    }),
  nationalId: Yup.string()
    .trim()
    .test('national-or-fayda', 'Enter either your National ID or Fayda ID', function (val) {
      return Boolean(val || this.parent.faydaId);
    }),
  tradeLicenseNumber: Yup.string().when('applicantType', {
    is: 'business',
    then: (s) => s.trim().min(3, 'Trade license number is required for registered businesses').required('Trade license number is required'),
    otherwise: (s) => s.trim(),
  }),
  description: Yup.string().trim().min(10, 'Describe your workshop or craft (at least 10 characters)').required('Shop description is required'),
  accountName: Yup.string().trim(),
  accountNumber: Yup.string().trim(),
});

export const disputeSchema = Yup.object({
  refType: Yup.string().oneOf(['order', 'booking', 'custom_request']).required('Select transaction type'),
  refId: Yup.string().trim().required('Transaction ID is required'),
  category: Yup.string().required('Select an issue category'),
  reason: Yup.string()
    .trim()
    .min(5, 'Describe the problem in at least 5 characters')
    .max(2000)
    .required('Dispute reason is required'),
  note: Yup.string().max(1000, 'Additional note is too long'),
});

export const supportSchema = Yup.object({
  topic: Yup.string().required(),
  subject: Yup.string().trim().max(150, 'Subject is too long'),
  message: Yup.string().trim().min(10, 'Describe your issue in at least 10 characters').required('Details are required'),
});

export const sellerContactSchema = Yup.object({
  name: Yup.string().trim().min(2, 'Contact name is required').required('Name is required'),
  role: Yup.string().oneOf(['designer', 'tailor']).required(),
  phone: Yup.string()
    .trim()
    .matches(phoneRegex, 'Enter a valid phone number')
    .required('Phone number is required'),
  specialty: Yup.string().trim(),
});
