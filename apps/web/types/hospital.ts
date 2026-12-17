export type Patient = {
  id: string;
  name: string;
  age: number;
  gender: string;
  contact: string;
  email?: string;
  address?: string;
  disease?: string;
  bloodGroup?: string;
  allergies?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  photoUrl?: string;
  status?: string;
};

export type Doctor = {
  id: string;
  name: string;
  age: number;
  gender: string;
  contact: string;
  email?: string;
  address?: string;
  specialization: string;
  qualification: string;
  availability: string;
  consultationFee: string;
  licenseNumber?: string;
};

export type Medicine = {
  id: string;
  name: string;
  manufacturer: string;
  category: string;
  priceCents: number;
  quantity: number;
  reorderLevel: number;
  description?: string;
  expiryDate?: string;
  batchNumber?: string;
  unit?: string;
};

export type CartItem = {
  medicine: Medicine;
  quantity: number;
  dosage: string;
  frequency: string;
  duration: string;
};

export type InvoiceItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type Invoice = {
  id: string;
  invoiceNo: string;
  patientId: string;
  patientName: string;
  status: 'PAID' | 'UNPAID' | 'DRAFT' | 'CANCELLED';
  date: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMode?: string;
};

export type Appointment = {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed';
  department?: string;
  type?: string;
  notes?: string;
};

export type Ward = {
  id: string;
  name: string;
  totalBeds: number;
  occupiedBeds: number;
};

export type Vital = {
  id: string;
  patientId: string;
  heartRate: number;
  systolic: number;
  diastolic: number;
  spo2: number;
  temperatureC: number;
  recordedAt: string;
};

export type Dispensation = {
  id: string;
  patientId: string;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    dosage: string;
    frequency: string;
    duration: string;
    medicine: { id: string; name: string; unit?: string | null };
  }>;
};

export type HospitalUser = {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Doctor' | 'Pharmacist' | 'Receptionist' | 'Staff';
  phone: string;
  department: string;
  joinDate: string;
  status: 'Active' | 'Inactive' | 'Suspended';
};

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

export type UserInvitation = {
  id: string;
  name: string;
  email: string;
  role: HospitalUser['role'];
  phone: string;
  department: string;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
  invitedBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
};

export type VerifyInvitationResult = {
  valid: boolean;
  status: InvitationStatus | 'INVALID';
  message?: string;
  invitation?: {
    name: string;
    email: string;
    role: string;
    department?: string | null;
    expiresAt: string;
  };
};

export type CommunicationTriggerType =
  | 'APPOINTMENT_CONFIRMATION'
  | 'APPOINTMENT_REMINDER_24H'
  | 'APPOINTMENT_RESCHEDULED'
  | 'APPOINTMENT_CANCELLED'
  | 'MISSED_APPOINTMENT_FOLLOWUP'
  | 'LAB_REPORT_READY'
  | 'FOLLOWUP_REMINDER'
  | 'PAYMENT_REMINDER'
  | 'POST_DISCHARGE_CHECK'
  | 'PREVENTIVE_HEALTH_RECALL';

export type HospitalCommunication = {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  appointmentId?: string;
  channel: 'WHATSAPP' | 'SMS';
  triggerType: CommunicationTriggerType;
  language: 'EN' | 'UR';
  messageContent: string;
  messageText?: string;
  status: 'SCHEDULED' | 'AWAITING_DELIVERY' | 'DELIVERED' | 'READ' | 'REPLIED' | 'FAILED';
  scheduledAt: string;
  sentAt?: string;
  patientReply?: string;
  replyReceivedAt?: string;
  intent?: 'CONFIRM' | 'RESCHEDULE' | 'CANCEL' | 'QUESTION' | 'CLINICAL_QUERY' | 'CONFIRMATION' | 'CANCELLATION' | 'RESCHEDULE_REQUEST';
  intentConfidence?: number;
  patientResponse?: {
    text: string;
    intent: 'CONFIRM' | 'RESCHEDULE' | 'CANCEL' | 'QUESTION';
    confidence: number;
    receivedAt: string;
    suggestedReply: string;
    actionRequired: boolean;
  };
};

export type InventoryIntelligenceItem = {
  medicineId: string;
  medicineName: string;
  genericName?: string;
  category: string;
  currentStock: number;
  reorderLevel: number;
  avgDailyUsage: number;
  monthlyUsage: number;
  daysRemaining: number;
  leadTimeDays: number;
  suggestedReorderQty: number;
  estimatedCostRupees: number;
  status: 'OPTIMAL' | 'LOW_STOCK' | 'CRITICAL' | 'EXPIRING_SOON' | 'EXCESS';
  expiryDate?: string;
};

export type DraftPurchaseOrder = {
  id: string;
  poNumber: string;
  createdAt: string;
  status: 'DRAFT' | 'APPROVED' | 'SUBMITTED';
  items: Array<{
    medicineId: string;
    medicineName: string;
    currentStock: number;
    suggestedQty: number;
    orderQty: number;
    unitPriceRupees: number;
    totalPriceRupees: number;
  }>;
  totalAmountRupees: number;
  approvedBy?: string;
};

export type AiReportInsights = {
  id: string;
  reportTitle: string;
  period: string;
  generatedAt: string;
  executiveSummary: string;
  kpis: {
    totalPatients: number;
    totalAppointments: number;
    bedOccupancyRate: number;
    totalRevenueRupees: number;
    unpaidRevenueRupees: number;
    topDepartment: string;
    medicineDispensedCount: number;
  };
  departmentVolume: Array<{ department: string; patientCount: number; percentage: number }>;
  observations: string[];
  areasRequiringAttention: string[];
  recommendedActions: string[];
};
