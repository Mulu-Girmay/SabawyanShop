import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import authReducer from '../features/auth/slice';
import cartReducer from '../features/cart/slice';
import notificationsReducer from '../features/notifications/slice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    notifications: notificationsReducer,
  },
});

export const useAppDispatch = () => useDispatch();
export const useAppSelector = useSelector;
