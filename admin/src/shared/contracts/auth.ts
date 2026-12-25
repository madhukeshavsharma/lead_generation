import { z } from 'zod';

export const LoginRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid admin email address'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginPayload = z.infer<typeof LoginRequestSchema>;

export interface AdminUserProfile {
  id: string;
  companyId: string;
  fullName: string;
  email: string;
  phone: string | null;
  companyName: string;
  role?: 'MEMBER' | 'ADMIN';
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  user: AdminUserProfile;
}

export const PasswordRuleSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/[a-z]/, 'Include at least one lowercase letter')
  .regex(/[0-9]/, 'Include at least one number');

export const ChangePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: PasswordRuleSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match',
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from current password',
  });

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const CreateAdminFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Enter a valid administrator email'),
  companyName: z.string().trim().min(2, 'Organization name is required').max(120),
  phone: z.string().trim().max(20).optional(),
  password: PasswordRuleSchema,
});
export type CreateAdminPayload = z.infer<typeof CreateAdminFormSchema>;

export interface MessageResponse {
  message: string;
}
