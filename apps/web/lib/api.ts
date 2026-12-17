import type {
  Appointment,
  Dispensation,
  Doctor,
  HospitalUser,
  InvitationStatus,
  Invoice,
  Medicine,
  Patient,
  UserInvitation,
  VerifyInvitationResult,
  Vital,
  Ward
} from '@/types/hospital';

/**
 * Demo Mode configuration:
 * Set NEXT_PUBLIC_DEMO_MODE="false" in .env.local to disable demo mode and use the real NestJS API.
 * By default (unset or "true"), the frontend runs 100% in standalone DEMO MODE using browser-side state.
 */
export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

async function getDemoStore() {
  const { demoStore } = await import('./demo-store');
  return demoStore;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api';

type DispensePayload = {
  patientId: string;
  invoiceId?: string;
  items: Array<{
    medicineId: string;
    quantity: number;
    dosage: string;
    frequency: string;
    duration: string;
  }>;
};

/** Thrown when the API can't be reached: offline, asleep, or still starting up. */
export class ApiUnreachableError extends Error {
  constructor() {
    super(
      "Can't reach the ERP server. Please wait a moment and try again."
    );
    this.name = 'ApiUnreachableError';
  }
}

/** Resolves true when the API answers its health check within `timeoutMs`. */
export async function pingApi(timeoutMs = 8000): Promise<boolean> {
  if (IS_DEMO_MODE) {
    return true;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}/health`, { cache: 'no-store', signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include'
    });
  } catch {
    throw new ApiUnreachableError();
  }

  // The hosting proxy answers 502/503/504 while the API is asleep or booting.
  // Preserve structured NestJS JSON errors (such as 503 SMTP configuration errors).
  if ([502, 503, 504].includes(response.status)) {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new ApiUnreachableError();
    }
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login') &&
      !window.location.pathname.startsWith('/accept-invite')
    ) {
      window.location.href = '/login';
      throw new Error('Session expired. Please log in again.');
    }
    const text = await response.text();
    let human = text;
    try {
      const json = JSON.parse(text);
      if (Array.isArray(json.message)) {
        human = json.message.join('\n');
      } else if (typeof json.message === 'string') {
        human = json.message;
      }
    } catch {
      // not JSON — use raw text as-is
    }
    throw new Error(human || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

type ApiInvoice = {
  id: string;
  invoiceNo: string;
  patientId: string;
  patient?: Patient;
  status: Invoice['status'];
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  paymentMode?: string;
  createdAt: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPriceCents: number;
    amountCents: number;
  }>;
};

type ApiAppointment = {
  id: string;
  patientId: string;
  patient?: Patient;
  doctorId: string;
  doctor?: Doctor;
  date: string;
  time: string;
  status: Appointment['status'];
  type?: string;
  notes?: string;
};

type ApiUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  department?: string | null;
  status?: HospitalUser['status'];
  createdAt?: string;
};

type ApiInvitation = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  department?: string | null;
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

function invoiceFromApi(invoice: ApiInvoice): Invoice {
  return {
    id: invoice.id,
    invoiceNo: invoice.invoiceNo,
    patientId: invoice.patientId,
    patientName: invoice.patient?.name ?? invoice.patientId,
    status: invoice.status,
    date: invoice.createdAt?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    items: invoice.items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPriceCents / 100,
      amount: item.amountCents / 100
    })),
    subtotal: invoice.subtotalCents / 100,
    discount: invoice.discountCents / 100,
    tax: invoice.taxCents / 100,
    total: invoice.totalCents / 100,
    paymentMode: invoice.paymentMode
  };
}

function invoiceToApi(invoice: Partial<Invoice>) {
  const items = invoice.items?.length
    ? invoice.items
    : [{ description: 'Consultation Fee', quantity: 1, unitPrice: 1500, amount: 1500 }];
  return {
    invoiceNo: invoice.invoiceNo,
    patientId: invoice.patientId,
    status: invoice.status ?? 'DRAFT',
    discountCents: Math.round((invoice.discount ?? 0) * 100),
    taxCents: Math.round((invoice.tax ?? 0) * 100),
    paymentMode: invoice.paymentMode,
    items: items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: Math.round(item.unitPrice * 100),
      amountCents: Math.round(item.amount * 100),
      sourceType: 'MANUAL'
    }))
  };
}

function appointmentFromApi(appointment: ApiAppointment): Appointment {
  return {
    id: appointment.id,
    patientId: appointment.patientId,
    patientName: appointment.patient?.name ?? appointment.patientId,
    doctorId: appointment.doctorId,
    doctorName: appointment.doctor?.name ?? appointment.doctorId,
    date: appointment.date.slice(0, 10),
    time: appointment.time,
    status: appointment.status,
    type: appointment.type ?? 'In-Person',
    notes: appointment.notes
  };
}

function appointmentToApi(appointment: Partial<Appointment>) {
  return {
    id: appointment.id,
    patientId: appointment.patientId,
    doctorId: appointment.doctorId,
    date: appointment.date,
    time: appointment.time,
    status: appointment.status ?? 'Pending',
    type: appointment.type ?? 'In-Person',
    notes: appointment.notes
  };
}

function userRoleFromApi(role: string): HospitalUser['role'] {
  const roles: Record<string, HospitalUser['role']> = {
    ADMIN: 'Admin',
    DOCTOR: 'Doctor',
    RECEPTIONIST: 'Receptionist',
    PHARMACIST: 'Pharmacist',
    STAFF: 'Staff'
  };
  return roles[role] ?? 'Staff';
}

function userRoleToApi(role: HospitalUser['role']) {
  const roles: Record<HospitalUser['role'], string> = {
    Admin: 'ADMIN',
    Doctor: 'DOCTOR',
    Receptionist: 'RECEPTIONIST',
    Pharmacist: 'PHARMACIST',
    Staff: 'STAFF'
  };
  return roles[role];
}

function userFromApi(user: ApiUser): HospitalUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: userRoleFromApi(user.role),
    phone: user.phone ?? '',
    department: user.department ?? '',
    joinDate: user.createdAt ? user.createdAt.slice(0, 10) : '',
    status: user.status ?? 'Active'
  };
}

function userToApi(user: Partial<HospitalUser>) {
  return {
    name: user.name,
    email: user.email,
    role: user.role ? userRoleToApi(user.role) : 'STAFF',
    phone: user.phone,
    department: user.department,
    status: user.status ?? 'Active'
  };
}

function invitationFromApi(inv: ApiInvitation): UserInvitation {
  return {
    id: inv.id,
    name: inv.name,
    email: inv.email,
    role: userRoleFromApi(inv.role),
    phone: inv.phone ?? '',
    department: inv.department ?? '',
    status: inv.status,
    expiresAt: inv.expiresAt,
    acceptedAt: inv.acceptedAt ?? null,
    revokedAt: inv.revokedAt ?? null,
    createdAt: inv.createdAt,
    invitedBy: inv.invitedBy ?? null
  };
}

export const hospitalApi = {
  login: async (email: string, password?: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).login(email);
    }
    return request<{ user: { id: string; name: string; role: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  logout: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      (await getDemoStore()).logout();
      return { success: true };
    }
    return request<{ success: boolean }>('/auth/logout', { method: 'POST' });
  },

  me: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getCurrentUser();
    }
    return request<{ id: string; name: string; role: string; email: string }>('/auth/me');
  },

  patients: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getPatients();
    }
    return request<Patient[]>('/patients');
  },

  createPatient: async (patient: Patient) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).createPatient(patient);
    }
    return request<Patient>('/patients', {
      method: 'POST',
      body: JSON.stringify(patient)
    });
  },

  updatePatient: async (id: string, patient: Patient) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updatePatient(id, patient);
    }
    return request<Patient>(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patient)
    });
  },

  deletePatient: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).deletePatient(id);
    }
    return request<Patient>(`/patients/${id}`, { method: 'DELETE' });
  },

  users: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getUsers();
    }
    return request<ApiUser[]>('/users').then((items) => items.map(userFromApi));
  },

  createUser: async (user: HospitalUser, password?: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).createUser(user);
    }
    return request<ApiUser>('/users', {
      method: 'POST',
      body: JSON.stringify({ ...userToApi(user), ...(password ? { password } : {}) })
    }).then(userFromApi);
  },

  updateUser: async (id: string, user: HospitalUser, password?: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateUser(id, user);
    }
    return request<ApiUser>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...userToApi(user), ...(password ? { password } : {}) })
    }).then(userFromApi);
  },

  deleteUser: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).deleteUser(id);
    }
    return request<ApiUser>(`/users/${id}`, { method: 'DELETE' }).then(userFromApi);
  },

  invitations: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return [] as UserInvitation[];
    }
    return request<ApiInvitation[]>('/invitations').then((items) => items.map(invitationFromApi));
  },

  createInvitation: async (payload: {
    name: string;
    email: string;
    role: HospitalUser['role'];
    phone?: string;
    department?: string;
  }) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      throw new Error('User invitations require the PostgreSQL backend API (Demo Mode is enabled).');
    }
    return request<ApiInvitation>('/invitations', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        role: userRoleToApi(payload.role),
        ...(payload.phone?.trim() ? { phone: payload.phone.trim() } : {}),
        ...(payload.department?.trim() ? { department: payload.department.trim() } : {})
      })
    }).then(invitationFromApi);
  },

  resendInvitation: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      throw new Error('User invitations require the PostgreSQL backend API.');
    }
    return request<ApiInvitation>(`/invitations/${encodeURIComponent(id)}/resend`, {
      method: 'POST'
    }).then(invitationFromApi);
  },

  revokeInvitation: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      throw new Error('User invitations require the PostgreSQL backend API.');
    }
    return request<ApiInvitation>(`/invitations/${encodeURIComponent(id)}/revoke`, {
      method: 'POST'
    }).then(invitationFromApi);
  },

  verifyInvitation: async (token: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return {
        valid: false,
        status: 'INVALID',
        message: 'Invitation verification requires the live backend API.'
      } as VerifyInvitationResult;
    }
    return request<VerifyInvitationResult>('/invitations/verify', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
  },

  acceptInvitation: async (payload: { token: string; password: string; confirmPassword: string }) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      throw new Error('Invitation acceptance requires the live backend API.');
    }
    return request<{ success: boolean; message: string; user: ApiUser }>('/invitations/accept', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  doctors: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getDoctors();
    }
    return request<Doctor[]>('/doctors');
  },

  createDoctor: async (doctor: Doctor) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).createDoctor(doctor);
    }
    return request<Doctor>('/doctors', {
      method: 'POST',
      body: JSON.stringify(doctor)
    });
  },

  updateDoctor: async (id: string, doctor: Doctor) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateDoctor(id, doctor);
    }
    return request<Doctor>(`/doctors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(doctor)
    });
  },

  deleteDoctor: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).deleteDoctor(id);
    }
    return request<Doctor>(`/doctors/${id}`, { method: 'DELETE' });
  },

  appointments: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getAppointments();
    }
    return request<ApiAppointment[]>('/appointments').then((items) => items.map(appointmentFromApi));
  },

  createAppointment: async (appointment: Appointment) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).createAppointment(appointment);
    }
    return request<ApiAppointment>('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointmentToApi(appointment))
    }).then(appointmentFromApi);
  },

  updateAppointment: async (id: string, appointment: Appointment) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateAppointment(id, appointment);
    }
    return request<ApiAppointment>(`/appointments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(appointmentToApi(appointment))
    }).then(appointmentFromApi);
  },

  deleteAppointment: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).deleteAppointment(id);
    }
    return request<ApiAppointment>(`/appointments/${id}`, { method: 'DELETE' }).then(appointmentFromApi);
  },

  invoices: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getInvoices();
    }
    return request<ApiInvoice[]>('/billing').then((items) => items.map(invoiceFromApi));
  },

  createInvoice: async (invoice: Partial<Invoice>) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).createInvoice(invoice);
    }
    return request<ApiInvoice>('/billing', {
      method: 'POST',
      body: JSON.stringify(invoiceToApi(invoice))
    }).then(invoiceFromApi);
  },

  updateInvoice: async (id: string, invoice: Partial<Invoice>) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateInvoice(id, invoice);
    }
    return request<ApiInvoice>(`/billing/${id}`, {
      method: 'PUT',
      body: JSON.stringify(invoiceToApi(invoice))
    }).then(invoiceFromApi);
  },

  updateInvoiceStatus: async (id: string, status: Invoice['status']) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateInvoiceStatus(id, status);
    }
    return request<ApiInvoice>(`/billing/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }).then(invoiceFromApi);
  },

  deleteInvoice: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).deleteInvoice(id);
    }
    return request<ApiInvoice>(`/billing/${id}`, { method: 'DELETE' }).then(invoiceFromApi);
  },

  medicines: async (params: { search?: string; category?: string } = {}) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getMedicines(params);
    }
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category && params.category !== 'all') query.set('category', params.category);
    const suffix = query.toString() ? `?${query}` : '';
    return request<Medicine[]>(`/pharmacy/medicines${suffix}`);
  },

  createMedicine: async (medicine: Medicine) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).createMedicine(medicine);
    }
    return request<Medicine>('/pharmacy/medicines', {
      method: 'POST',
      body: JSON.stringify(medicine)
    });
  },

  updateMedicine: async (id: string, medicine: Medicine) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateMedicine(id, medicine);
    }
    return request<Medicine>(`/pharmacy/medicines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(medicine)
    });
  },

  deleteMedicine: async (id: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).deleteMedicine(id);
    }
    return request<Medicine>(`/pharmacy/medicines/${id}`, { method: 'DELETE' });
  },

  dispense: async (payload: DispensePayload) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).dispense(payload);
    }
    return request<{ dispensation: unknown; invoice: ApiInvoice }>('/pharmacy/dispense', {
      method: 'POST',
      body: JSON.stringify(payload)
    }).then((result) => ({ ...result, invoice: invoiceFromApi(result.invoice) }));
  },

  wards: async () => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getWards();
    }
    return request<Ward[]>('/wards');
  },

  updateWardOccupancy: async (id: string, occupiedBeds: number) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).updateWardOccupancy(id, occupiedBeds);
    }
    return request<Ward>(`/wards/${id}/occupancy`, {
      method: 'PATCH',
      body: JSON.stringify({ occupiedBeds })
    });
  },

  vitals: async (patientId: string, take = 12) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getVitals(patientId, take);
    }
    return request<Vital[]>(`/patients/${encodeURIComponent(patientId)}/vitals?take=${take}`);
  },

  recordVital: async (patientId: string, vital: Omit<Vital, 'id' | 'patientId' | 'recordedAt'>) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).recordVital(patientId, vital);
    }
    return request<Vital>(`/patients/${encodeURIComponent(patientId)}/vitals`, {
      method: 'POST',
      body: JSON.stringify(vital)
    });
  },

  dispensations: async (patientId?: string, take = 5) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      return (await getDemoStore()).getDispensations(patientId, take);
    }
    const query = new URLSearchParams({ take: String(take) });
    if (patientId) query.set('patientId', patientId);
    return request<Dispensation[]>(`/pharmacy/dispensations?${query}`);
  }
};
