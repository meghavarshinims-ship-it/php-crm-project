import { z } from 'zod'

// Status
export const userStatusSchema = z.union([
  z.literal('active'),
  z.literal('inactive'),
  z.literal('invited'),
  z.literal('suspended'),
])
export type UserStatus = z.infer<typeof userStatusSchema>

// Roles
export const userRoleSchema = z.union([
  z.literal('superadmin'),
  z.literal('admin'),
  z.literal('cashier'),
  z.literal('manager'),
])

// Employee schema (expanded for form)
export const employeeSchema = z.object({
  // Login Details
  username: z.string(),
  password: z.string(),
  // Personal Details
  firstName: z.string(),
  lastName: z.string(),
  workEmail: z.string(),
  personalEmail: z.string().optional(),
  mobileNo: z.string(),
  workPhoneNo: z.string().optional(),
  country: z.string(),
  state: z.string(),
  city: z.string(),
  dateOfBirth: z.date(),
  address: z.string(),
  // Work Details
  jobTitle: z.string(),
  employeeRole: userRoleSchema,
  // Pay Details
  salaryType: z.string(),
  salaryEffectiveDate: z.date(),
  currentPay: z.string(),
  // Emergency Contact
  emergencyFirstName: z.string(),
  emergencyLastName: z.string(),
  emergencyEmail: z.string(),
  emergencyMobileNo: z.string(),
  emergencyRelationship: z.string(),
})

export type Employee = z.infer<typeof employeeSchema>

// User schema (for list, unchanged)
export const userSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  username: z.string(),
  email: z.string(),
  phoneNumber: z.string(),
  status: userStatusSchema,
  role: userRoleSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})
export type User = z.infer<typeof userSchema>

export const userListSchema = z.array(userSchema)