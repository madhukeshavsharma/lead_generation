import type {
  AuthSessionResponse,
  BusinessDocument,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ResetPasswordPayload,
  SignupPayload,
  SignupResponse,
  UpdateProfilePayload,
  UploadProfileDocumentPayload,
  UserProfile,
} from '@/shared/contracts/auth';

export interface AuthGateway {
  signup(payload: SignupPayload): Promise<SignupResponse>;
  login(payload: LoginPayload): Promise<AuthSessionResponse>;
  refreshSession(): Promise<AuthSessionResponse | null>;
  logout(): Promise<void>;
  forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse>;
  resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse>;
  getProfile(): Promise<UserProfile>;
  updateProfile(payload: UpdateProfilePayload): Promise<UserProfile>;
  uploadDocument(payload: UploadProfileDocumentPayload): Promise<BusinessDocument>;
  deleteDocument(docId: string): Promise<void>;
  changePassword(payload: ChangePasswordPayload): Promise<MessageResponse>;
}
