import type { AuthGateway } from '@/shared/api/authGateway.types';
import { requestJson, setAccessToken } from '@/shared/api/httpClient';
import type {
  AuthSessionResponse,
  BusinessDocument,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ResetPasswordPayload,
  SignupPayload,
  UpdateProfilePayload,
  UploadProfileDocumentPayload,
  UserProfile,
} from '@/shared/contracts/auth';

export const httpAuthClient: AuthGateway = {
  async signup(payload: SignupPayload): Promise<AuthSessionResponse> {
    const session = await requestJson<AuthSessionResponse>('/auth/signup', {
      method: 'POST',
      body: payload,
    });
    setAccessToken(session.accessToken);
    return session;
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const session = await requestJson<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
    setAccessToken(session.accessToken);
    return session;
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    try {
      const session = await requestJson<AuthSessionResponse>('/auth/refresh', {
        method: 'POST',
        retryOnUnauthorized: false,
      });
      setAccessToken(session.accessToken);
      return session;
    } catch {
      setAccessToken(null);
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await requestJson<void>('/auth/logout', { method: 'POST' });
    } finally {
      setAccessToken(null);
    }
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse> {
    return requestJson<MessageResponse>('/auth/forgot-password', {
      method: 'POST',
      body: payload,
    });
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse> {
    return requestJson<MessageResponse>('/auth/reset-password', {
      method: 'POST',
      body: payload,
    });
  },

  async getProfile(): Promise<UserProfile> {
    const res = await requestJson<{ user: UserProfile }>('/profile', {
      method: 'GET',
      auth: true,
    });
    return res.user;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const res = await requestJson<{ user: UserProfile }>('/profile', {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
    return res.user;
  },

  async uploadDocument(payload: UploadProfileDocumentPayload): Promise<BusinessDocument> {
    const res = await requestJson<{ document: BusinessDocument }>('/profile/documents', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.document;
  },

  async deleteDocument(docId: string): Promise<void> {
    await requestJson<void>(`/profile/documents/${encodeURIComponent(docId)}`, {
      method: 'DELETE',
      auth: true,
    });
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    return requestJson<MessageResponse>('/profile/change-password', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },
};
