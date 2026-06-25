import { createSlice } from '@reduxjs/toolkit';

const stored = localStorage.getItem('user');
const initialState = stored
  ? JSON.parse(stored)
  : { userInfo: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      state.userInfo = action.payload;
      localStorage.setItem('user', JSON.stringify(state));
    },
    logout: (state) => {
      state.userInfo = null;
      localStorage.removeItem('user');
    },
    updateProfile: (state, action) => {
      state.userInfo = { ...state.userInfo, ...action.payload };
      localStorage.setItem('user', JSON.stringify(state));
    },
  },
});

export const { setCredentials, logout, updateProfile } = authSlice.actions;
export default authSlice.reducer;
