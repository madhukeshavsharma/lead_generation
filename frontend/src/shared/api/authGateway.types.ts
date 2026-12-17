import type {
  AuthSessionResponse,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ResetPasswordPayload,
  SignupPayload,
  UpdateProfilePayload,
  UserProfile,
} from '@/shared/contracts/auth';

export interface AuthGateway {
  signup(payload: SignupPayload): Promise<AuthSessionResponse>;
  login(payload: LoginPayload): Promise<AuthSessionResponse>;
  refreshSession(): Promise<AuthSessionResponse | null>;
  logout(): Promise<void>;
  forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse>;
  resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse>;
  getProfile(): Promise<UserProfile>;
  updateProfile(payload: UpdateProfilePayload): Promise<UserProfile>;
  changePassword(payload: ChangePasswordPayload): Promise<MessageResponse>;
}
