import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiRequest } from "../../lib/api.js";

function rejectWithMessage(error, rejectWithValue) {
  return rejectWithValue(error instanceof Error ? error.message : "The request could not be completed.");
}

export const loadCurrentUser = createAsyncThunk("auth/loadCurrentUser", async (_, { rejectWithValue }) => {
  try {
    return await apiRequest("/api/v1/auth/me");
  } catch (error) {
    return rejectWithMessage(error, rejectWithValue);
  }
});

export const loginUser = createAsyncThunk("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    return await apiRequest("/api/v1/auth/login", { method: "POST", body: credentials });
  } catch (error) {
    return rejectWithMessage(error, rejectWithValue);
  }
});

export const registerUser = createAsyncThunk("auth/register", async (details, { rejectWithValue }) => {
  try {
    return await apiRequest("/api/v1/auth/register", { method: "POST", body: details });
  } catch (error) {
    return rejectWithMessage(error, rejectWithValue);
  }
});

export const logoutUser = createAsyncThunk("auth/logout", async (_, { rejectWithValue }) => {
  try {
    await apiRequest("/api/v1/auth/logout", { method: "POST" });
  } catch (error) {
    return rejectWithMessage(error, rejectWithValue);
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, status: "checking", error: null },
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(loadCurrentUser.pending, (state) => {
        state.status = "checking";
      })
      .addCase(loadCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(loadCurrentUser.rejected, (state) => {
        state.user = null;
        state.status = "anonymous";
      })
      .addCase(loginUser.pending, (state) => {
        state.status = "submitting";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "anonymous";
        state.error = action.payload || action.error.message;
      })
      .addCase(registerUser.pending, (state) => {
        state.status = "submitting";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "anonymous";
        state.error = action.payload || action.error.message;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.status = "anonymous";
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.user = null;
        state.status = "anonymous";
        state.error = action.payload || action.error.message;
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
