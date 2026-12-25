import { z } from 'zod';
import { AccountStatusSchema, SubscriptionSummarySchema } from '@/shared/contracts/subscription';

export const BusinessDocumentSchema = z.object({
  id: z.string(),
  docType: z.string().trim().min(1),
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().max(120),
  sizeBytes: z.number().nonnegative(),
  certificateNumber: z.string().trim().max(80).default(''),
  expiryDate: z.string().trim().max(40).default(''),
  uploadedAt: z.string(),
  dataUrl: z.string().max(520000).optional(),
});
export type BusinessDocument = z.infer<typeof BusinessDocumentSchema>;

export const BusinessDetailsSchema = z.object({
  tradeRole: z.string().trim().max(80).default('Manufacturer & Exporter'),
  legalEntityType: z.string().trim().max(80).default('Private Limited'),
  yearEstablished: z.string().trim().max(10).default(''),
  website: z.string().trim().max(160).default(''),
  gstVatNumber: z.string().trim().max(60).default(''),
  cinRegistrationNo: z.string().trim().max(60).default(''),
  iecCode: z.string().trim().max(60).default(''),
  dunsNumber: z.string().trim().max(40).default(''),
  drugLicenseNo: z.string().trim().max(80).default(''),
  cdscoReachNumber: z.string().trim().max(80).default(''),
  plantAddress: z.string().trim().max(300).default(''),
  businessSegments: z.array(z.string().trim().max(80)).default([]),
  certifications: z.array(z.string().trim().max(80)).default([]),
  pharmacopeiaGrades: z.array(z.string().trim().max(40)).default([]),
  incoterms: z.array(z.string().trim().max(40)).default([]),
  annualCapacity: z.string().trim().max(120).default(''),
  cleanroomStandard: z.string().trim().max(120).default(''),
  packagingColdChain: z.string().trim().max(180).default(''),
  primaryCasNumbers: z.string().trim().max(400).default(''),
  documents: z.array(BusinessDocumentSchema).default([]),
});
export type BusinessDetails = z.infer<typeof BusinessDetailsSchema>;

export const UserProfileSchema = z.object({
  id: z.string(),
  companyId: z.string(),
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().nullable(),
  companyName: z.string().min(2),
  city: z.string().nullable(),
  country: z.string().nullable(),
  bio: z.string().nullable(),
  emailVerified: z.boolean(),
  role: z.enum(['MEMBER', 'ADMIN']).optional(),
  accountStatus: AccountStatusSchema.default('ACTIVE'),
  subscription: SubscriptionSummarySchema.optional(),
  businessDetails: BusinessDetailsSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const PasswordRuleSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/[a-z]/, 'Include at least one lowercase letter')
  .regex(/[0-9]/, 'Include at least one number');

export const SignupRequestSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().email('Enter a valid work email'),
    companyName: z.string().trim().min(2, 'Company name is required').max(120),
    phone: z
      .string()
      .trim()
      .max(20)
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    password: PasswordRuleSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type SignupFormInput = z.input<typeof SignupRequestSchema>;
export type SignupPayload = Omit<z.infer<typeof SignupRequestSchema>, 'confirmPassword'>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginPayload = z.infer<typeof LoginRequestSchema>;

export const ForgotPasswordRequestSchema = z.object({
  email: z.string().trim().email('Enter your registered email address'),
});
export type ForgotPasswordPayload = z.infer<typeof ForgotPasswordRequestSchema>;

export const ResetPasswordRequestSchema = z
  .object({
    token: z.string().trim().min(6, 'Reset token is required'),
    newPassword: PasswordRuleSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type ResetPasswordFormInput = z.input<typeof ResetPasswordRequestSchema>;
export type ResetPasswordPayload = {
  token: string;
  newPassword: string;
};

export const UpdateProfileRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: z.string().trim().max(20).nullable().optional(),
  companyName: z.string().trim().min(2, 'Company name must be at least 2 characters').max(120),
  city: z.string().trim().max(80).nullable().optional(),
  country: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  businessDetails: BusinessDetailsSchema.optional(),
});
export type UpdateProfilePayload = z.infer<typeof UpdateProfileRequestSchema>;

export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: PasswordRuleSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type ChangePasswordFormInput = z.input<typeof ChangePasswordRequestSchema>;
export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};

export interface AuthSessionResponse {
  accessToken: string;
  user: UserProfile;
}

export interface SignupPendingResponse {
  pendingVerification: true;
  accountStatus: 'PENDING_VERIFICATION';
  message: string;
  user: UserProfile;
}

export type SignupResponse = AuthSessionResponse | SignupPendingResponse;

export function isAuthSessionResponse(res: SignupResponse): res is AuthSessionResponse {
  return 'accessToken' in res && typeof res.accessToken === 'string' && res.accessToken.length > 0;
}

export const UploadProfileDocumentSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  docType: z.string().trim().min(1, 'Document type is required').max(60),
  fileName: z.string().trim().min(1, 'File name is required').max(160),
  mimeType: z.string().trim().max(120).default('application/octet-stream'),
  sizeBytes: z.number().int().min(1).max(5 * 1024 * 1024, 'Document must be 5 MB or smaller'),
  certificateNumber: z.string().trim().max(80).optional().default(''),
  expiryDate: z.string().trim().max(40).optional().default(''),
  dataUrl: z.string().max(520000).optional(),
});
export type UploadProfileDocumentPayload = z.infer<typeof UploadProfileDocumentSchema>;

export interface MessageResponse {
  message: string;
  /** Mock-only helper token for previewing Reset Password flow before backend email is wired */
  devResetToken?: string;
}
