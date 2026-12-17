import type {
  Appointment,
  Dispensation,
  Doctor,
  HospitalUser,
  Invoice,
  Medicine,
  Patient,
  Vital,
  Ward
} from '@/types/hospital';

import {
  appointments as initialAppointments,
  dispensations as initialDispensations,
  doctors as initialDoctors,
  hospitalUsers as initialUsers,
  invoices as initialInvoices,
  medicines as initialMedicines,
  patients as initialPatients,
  vitals as initialVitals,
  wards as initialWards
} from './mock-data';

const STORAGE_KEYS = {
  PATIENTS: 'zm_hms_patients',
  DOCTORS: 'zm_hms_doctors',
  APPOINTMENTS: 'zm_hms_appointments',
  WARDS: 'zm_hms_wards',
  MEDICINES: 'zm_hms_medicines',
  INVOICES: 'zm_hms_invoices',
  USERS: 'zm_hms_users',
  VITALS: 'zm_hms_vitals',
  DISPENSATIONS: 'zm_hms_dispensations',
  CURRENT_USER: 'zm_hms_current_user',
  DEMO_INITIALIZED: 'zm_hms_demo_v2_initialized'
} as const;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn(`[DemoStore] Failed to read ${key} from localStorage:`, e);
    return fallback;
  }
}

function saveStorage<T>(key: string, data: T): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn(`[DemoStore] Failed to save ${key} to localStorage:`, e);
  }
}

class DemoStore {
  private patients: Patient[] = initialPatients;
  private doctors: Doctor[] = initialDoctors;
  private appointments: Appointment[] = initialAppointments;
  private wards: Ward[] = initialWards;
  private medicines: Medicine[] = initialMedicines;
  private invoices: Invoice[] = initialInvoices;
  private users: HospitalUser[] = initialUsers;
  private vitals: Vital[] = initialVitals;
  private dispensations: Dispensation[] = initialDispensations;
  private currentUser: HospitalUser = initialUsers[0];
  private initialized = false;

  constructor() {
    this.init();
  }

  private init() {
    if (!isBrowser()) return;
    if (this.initialized) return;

    // Check version token: if older mock structure was cached, refresh with our Pakistani dataset
    const isV2 = localStorage.getItem(STORAGE_KEYS.DEMO_INITIALIZED);
    if (!isV2) {
      this.resetToDefaults();
      this.initialized = true;
      return;
    }

    this.patients = loadStorage<Patient[]>(STORAGE_KEYS.PATIENTS, initialPatients);
    this.doctors = loadStorage<Doctor[]>(STORAGE_KEYS.DOCTORS, initialDoctors);
    this.appointments = loadStorage<Appointment[]>(STORAGE_KEYS.APPOINTMENTS, initialAppointments);
    this.wards = loadStorage<Ward[]>(STORAGE_KEYS.WARDS, initialWards);
    this.medicines = loadStorage<Medicine[]>(STORAGE_KEYS.MEDICINES, initialMedicines);
    this.invoices = loadStorage<Invoice[]>(STORAGE_KEYS.INVOICES, initialInvoices);
    this.users = loadStorage<HospitalUser[]>(STORAGE_KEYS.USERS, initialUsers);
    this.vitals = loadStorage<Vital[]>(STORAGE_KEYS.VITALS, initialVitals);
    this.dispensations = loadStorage<Dispensation[]>(STORAGE_KEYS.DISPENSATIONS, initialDispensations);

    const storedUser = loadStorage<HospitalUser | null>(STORAGE_KEYS.CURRENT_USER, null);
    if (storedUser) {
      this.currentUser = storedUser;
    } else {
      this.currentUser = this.users[0] ?? initialUsers[0];
    }

    this.initialized = true;
  }

  public resetToDefaults() {
    this.patients = [...initialPatients];
    this.doctors = [...initialDoctors];
    this.appointments = [...initialAppointments];
    this.wards = [...initialWards];
    this.medicines = [...initialMedicines];
    this.invoices = [...initialInvoices];
    this.users = [...initialUsers];
    this.vitals = [...initialVitals];
    this.dispensations = [...initialDispensations];
    this.currentUser = this.users[0];

    if (isBrowser()) {
      saveStorage(STORAGE_KEYS.PATIENTS, this.patients);
      saveStorage(STORAGE_KEYS.DOCTORS, this.doctors);
      saveStorage(STORAGE_KEYS.APPOINTMENTS, this.appointments);
      saveStorage(STORAGE_KEYS.WARDS, this.wards);
      saveStorage(STORAGE_KEYS.MEDICINES, this.medicines);
      saveStorage(STORAGE_KEYS.INVOICES, this.invoices);
      saveStorage(STORAGE_KEYS.USERS, this.users);
      saveStorage(STORAGE_KEYS.VITALS, this.vitals);
      saveStorage(STORAGE_KEYS.DISPENSATIONS, this.dispensations);
      saveStorage(STORAGE_KEYS.CURRENT_USER, this.currentUser);
      localStorage.setItem(STORAGE_KEYS.DEMO_INITIALIZED, 'true');

      // Also set standard keys for layout
      localStorage.setItem('userEmail', this.currentUser.email);
      localStorage.setItem('userName', this.currentUser.name);
      localStorage.setItem('userRole', 'ADMIN');
    }
  }

  // --- Auth & Session ---
  public getCurrentUser(): { id: string; name: string; role: string; email: string } {
    this.init();
    const roleMapping: Record<string, string> = {
      Admin: 'ADMIN',
      Doctor: 'DOCTOR',
      Receptionist: 'RECEPTIONIST',
      Pharmacist: 'PHARMACIST',
      Staff: 'STAFF'
    };
    return {
      id: this.currentUser.id,
      name: this.currentUser.name,
      role: roleMapping[this.currentUser.role] ?? 'ADMIN',
      email: this.currentUser.email
    };
  }

  public login(email: string): { user: { id: string; name: string; role: string } } {
    this.init();
    const matched = this.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ?? this.users[0];
    this.currentUser = matched;
    saveStorage(STORAGE_KEYS.CURRENT_USER, matched);

    const roleMapping: Record<string, string> = {
      Admin: 'ADMIN',
      Doctor: 'DOCTOR',
      Receptionist: 'RECEPTIONIST',
      Pharmacist: 'PHARMACIST',
      Staff: 'STAFF'
    };
    const role = roleMapping[matched.role] ?? 'ADMIN';

    if (isBrowser()) {
      localStorage.setItem('userEmail', matched.email);
      localStorage.setItem('userName', matched.name);
      localStorage.setItem('userRole', role);
    }

    return {
      user: {
        id: matched.id,
        name: matched.name,
        role
      }
    };
  }

  public logout(): void {
    if (isBrowser()) {
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userName');
      localStorage.removeItem('userRole');
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }

  // --- Patients ---
  public getPatients(): Patient[] {
    this.init();
    return [...this.patients];
  }

  public createPatient(patient: Patient): Patient {
    this.init();
    const id = patient.id || `P${Date.now()}`;
    const newPatient: Patient = { ...patient, id };
    this.patients = [newPatient, ...this.patients];
    saveStorage(STORAGE_KEYS.PATIENTS, this.patients);
    return newPatient;
  }

  public updatePatient(id: string, updated: Patient): Patient {
    this.init();
    this.patients = this.patients.map((p) => (p.id === id ? { ...p, ...updated } : p));
    saveStorage(STORAGE_KEYS.PATIENTS, this.patients);
    return { ...updated, id };
  }

  public deletePatient(id: string): Patient {
    this.init();
    const found = this.patients.find((p) => p.id === id);
    this.patients = this.patients.filter((p) => p.id !== id);
    saveStorage(STORAGE_KEYS.PATIENTS, this.patients);
    return found || { id, name: 'Deleted Patient', age: 0, gender: 'Other', contact: '' };
  }

  // --- Doctors ---
  public getDoctors(): Doctor[] {
    this.init();
    return [...this.doctors];
  }

  public createDoctor(doctor: Doctor): Doctor {
    this.init();
    const id = doctor.id || `D${Date.now()}`;
    const newDoc: Doctor = { ...doctor, id };
    this.doctors = [newDoc, ...this.doctors];
    saveStorage(STORAGE_KEYS.DOCTORS, this.doctors);
    return newDoc;
  }

  public updateDoctor(id: string, updated: Doctor): Doctor {
    this.init();
    this.doctors = this.doctors.map((d) => (d.id === id ? { ...d, ...updated } : d));
    saveStorage(STORAGE_KEYS.DOCTORS, this.doctors);
    return { ...updated, id };
  }

  public deleteDoctor(id: string): Doctor {
    this.init();
    const found = this.doctors.find((d) => d.id === id);
    this.doctors = this.doctors.filter((d) => d.id !== id);
    saveStorage(STORAGE_KEYS.DOCTORS, this.doctors);
    return found || { id, name: 'Deleted Doctor', age: 0, gender: 'Other', contact: '', specialization: '', qualification: '', availability: 'no', consultationFee: '0' };
  }

  // --- Appointments ---
  public getAppointments(): Appointment[] {
    this.init();
    return [...this.appointments];
  }

  public createAppointment(apt: Appointment): Appointment {
    this.init();
    const id = apt.id || `APT${Date.now()}`;
    const patient = this.patients.find((p) => p.id === apt.patientId);
    const doctor = this.doctors.find((d) => d.id === apt.doctorId);
    const newApt: Appointment = {
      ...apt,
      id,
      patientName: patient?.name ?? apt.patientName ?? apt.patientId,
      doctorName: doctor?.name ?? apt.doctorName ?? apt.doctorId
    };
    this.appointments = [newApt, ...this.appointments];
    saveStorage(STORAGE_KEYS.APPOINTMENTS, this.appointments);
    return newApt;
  }

  public updateAppointment(id: string, updated: Appointment): Appointment {
    this.init();
    const patient = this.patients.find((p) => p.id === updated.patientId);
    const doctor = this.doctors.find((d) => d.id === updated.doctorId);
    const next: Appointment = {
      ...updated,
      id,
      patientName: patient?.name ?? updated.patientName,
      doctorName: doctor?.name ?? updated.doctorName
    };
    this.appointments = this.appointments.map((a) => (a.id === id ? next : a));
    saveStorage(STORAGE_KEYS.APPOINTMENTS, this.appointments);
    return next;
  }

  public deleteAppointment(id: string): Appointment {
    this.init();
    const found = this.appointments.find((a) => a.id === id);
    this.appointments = this.appointments.filter((a) => a.id !== id);
    saveStorage(STORAGE_KEYS.APPOINTMENTS, this.appointments);
    return found || { id, patientId: '', patientName: '', doctorId: '', doctorName: '', date: '', time: '', status: 'Cancelled' };
  }

  // --- Wards ---
  public getWards(): Ward[] {
    this.init();
    return [...this.wards];
  }

  public updateWardOccupancy(id: string, occupiedBeds: number): Ward {
    this.init();
    this.wards = this.wards.map((w) => {
      if (w.id === id) {
        const clamped = Math.max(0, Math.min(w.totalBeds, occupiedBeds));
        return { ...w, occupiedBeds: clamped };
      }
      return w;
    });
    saveStorage(STORAGE_KEYS.WARDS, this.wards);
    const updated = this.wards.find((w) => w.id === id);
    return updated!;
  }

  // --- Pharmacy & Medicines ---
  public getMedicines(params: { search?: string; category?: string } = {}): Medicine[] {
    this.init();
    let result = [...this.medicines];
    if (params.category && params.category !== 'all') {
      result = result.filter((m) => m.category.toLowerCase() === params.category?.toLowerCase());
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      result = result.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.manufacturer.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      );
    }
    return result;
  }

  public createMedicine(med: Medicine): Medicine {
    this.init();
    const id = med.id || `M${Date.now()}`;
    const newMed: Medicine = { ...med, id };
    this.medicines = [newMed, ...this.medicines];
    saveStorage(STORAGE_KEYS.MEDICINES, this.medicines);
    return newMed;
  }

  public updateMedicine(id: string, updated: Medicine): Medicine {
    this.init();
    this.medicines = this.medicines.map((m) => (m.id === id ? { ...m, ...updated } : m));
    saveStorage(STORAGE_KEYS.MEDICINES, this.medicines);
    return { ...updated, id };
  }

  public deleteMedicine(id: string): Medicine {
    this.init();
    const found = this.medicines.find((m) => m.id === id);
    this.medicines = this.medicines.filter((m) => m.id !== id);
    saveStorage(STORAGE_KEYS.MEDICINES, this.medicines);
    return found || { id, name: 'Deleted Medicine', manufacturer: '', category: '', priceCents: 0, quantity: 0, reorderLevel: 0 };
  }

  public dispense(payload: {
    patientId: string;
    invoiceId?: string;
    items: Array<{
      medicineId: string;
      quantity: number;
      dosage: string;
      frequency: string;
      duration: string;
    }>;
  }): { dispensation: Dispensation; invoice: Invoice } {
    this.init();
    const patient = this.patients.find((p) => p.id === payload.patientId);
    const patientName = patient?.name ?? payload.patientId;

    // 1. Decrement inventory
    const dispensationItems: Dispensation['items'] = [];
    const invoiceItemsToAdd: Invoice['items'] = [];

    payload.items.forEach((item) => {
      const med = this.medicines.find((m) => m.id === item.medicineId);
      if (med) {
        med.quantity = Math.max(0, med.quantity - item.quantity);
        dispensationItems.push({
          id: `DSPI${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          quantity: item.quantity,
          dosage: item.dosage,
          frequency: item.frequency,
          duration: item.duration,
          medicine: { id: med.id, name: med.name, unit: med.unit }
        });
        const unitPrice = med.priceCents / 100;
        invoiceItemsToAdd.push({
          description: `Pharmacy: ${med.name} (${item.dosage}, ${item.quantity} units)`,
          quantity: item.quantity,
          unitPrice,
          amount: unitPrice * item.quantity
        });
      }
    });

    saveStorage(STORAGE_KEYS.MEDICINES, this.medicines);

    // 2. Record dispensation
    const newDispensation: Dispensation = {
      id: `DSP${Date.now()}`,
      patientId: payload.patientId,
      createdAt: new Date().toISOString(),
      items: dispensationItems
    };
    this.dispensations = [newDispensation, ...this.dispensations];
    saveStorage(STORAGE_KEYS.DISPENSATIONS, this.dispensations);

    // 3. Update or create invoice
    let targetInvoice: Invoice;
    const existing = payload.invoiceId ? this.invoices.find((inv) => inv.id === payload.invoiceId) : null;

    if (existing) {
      const combinedItems = [...existing.items, ...invoiceItemsToAdd];
      const subtotal = combinedItems.reduce((s, it) => s + it.amount, 0);
      const total = subtotal - (existing.discount || 0) + (existing.tax || 0);
      targetInvoice = {
        ...existing,
        items: combinedItems,
        subtotal,
        total
      };
      this.invoices = this.invoices.map((inv) => (inv.id === targetInvoice.id ? targetInvoice : inv));
    } else {
      const subtotal = invoiceItemsToAdd.reduce((s, it) => s + it.amount, 0);
      targetInvoice = {
        id: `INV${Date.now()}`,
        invoiceNo: `B26-${String(this.invoices.length + 1).padStart(3, '0')}`,
        patientId: payload.patientId,
        patientName,
        status: 'UNPAID',
        date: new Date().toISOString().slice(0, 10),
        items: invoiceItemsToAdd,
        subtotal,
        discount: 0,
        tax: 0,
        total: subtotal,
        paymentMode: 'Cash'
      };
      this.invoices = [targetInvoice, ...this.invoices];
    }

    saveStorage(STORAGE_KEYS.INVOICES, this.invoices);
    return { dispensation: newDispensation, invoice: targetInvoice };
  }

  // --- Invoices & Billing ---
  public getInvoices(): Invoice[] {
    this.init();
    return [...this.invoices];
  }

  public createInvoice(invoice: Partial<Invoice>): Invoice {
    this.init();
    const id = invoice.id || `INV${Date.now()}`;
    const patient = this.patients.find((p) => p.id === invoice.patientId);
    const patientName = patient?.name ?? invoice.patientName ?? invoice.patientId ?? 'Walk-in Patient';
    const items = invoice.items?.length
      ? invoice.items
      : [{ description: 'Consultation Fee', quantity: 1, unitPrice: 2000, amount: 2000 }];
    const subtotal = items.reduce((s, it) => s + it.amount, 0);
    const discount = invoice.discount || 0;
    const tax = invoice.tax || 0;
    const total = invoice.total ?? subtotal - discount + tax;

    const newInv: Invoice = {
      id,
      invoiceNo: invoice.invoiceNo || `B26-${String(this.invoices.length + 1).padStart(3, '0')}`,
      patientId: invoice.patientId || 'P001',
      patientName,
      status: invoice.status || 'DRAFT',
      date: invoice.date || new Date().toISOString().slice(0, 10),
      items,
      subtotal,
      discount,
      tax,
      total,
      paymentMode: invoice.paymentMode || 'Cash'
    };
    this.invoices = [newInv, ...this.invoices];
    saveStorage(STORAGE_KEYS.INVOICES, this.invoices);
    return newInv;
  }

  public updateInvoice(id: string, invoice: Partial<Invoice>): Invoice {
    this.init();
    this.invoices = this.invoices.map((inv) => {
      if (inv.id === id) {
        const next = { ...inv, ...invoice, id };
        if (invoice.items) {
          next.subtotal = invoice.items.reduce((s, it) => s + it.amount, 0);
          next.total = next.subtotal - (next.discount || 0) + (next.tax || 0);
        }
        return next;
      }
      return inv;
    });
    saveStorage(STORAGE_KEYS.INVOICES, this.invoices);
    const updated = this.invoices.find((inv) => inv.id === id);
    return updated!;
  }

  public updateInvoiceStatus(id: string, status: Invoice['status']): Invoice {
    this.init();
    this.invoices = this.invoices.map((inv) => (inv.id === id ? { ...inv, status } : inv));
    saveStorage(STORAGE_KEYS.INVOICES, this.invoices);
    const updated = this.invoices.find((inv) => inv.id === id);
    return updated!;
  }

  public deleteInvoice(id: string): Invoice {
    this.init();
    const found = this.invoices.find((inv) => inv.id === id);
    this.invoices = this.invoices.filter((inv) => inv.id !== id);
    saveStorage(STORAGE_KEYS.INVOICES, this.invoices);
    return found || { id, invoiceNo: '', patientId: '', patientName: '', status: 'CANCELLED', date: '', items: [], subtotal: 0, discount: 0, tax: 0, total: 0 };
  }

  // --- Users ---
  public getUsers(): HospitalUser[] {
    this.init();
    return [...this.users];
  }

  public createUser(user: HospitalUser): HospitalUser {
    this.init();
    const id = user.id || `U${Date.now()}`;
    const newUser: HospitalUser = {
      ...user,
      id,
      joinDate: user.joinDate || new Date().toISOString().slice(0, 10),
      status: user.status || 'Active'
    };
    this.users = [newUser, ...this.users];
    saveStorage(STORAGE_KEYS.USERS, this.users);
    return newUser;
  }

  public updateUser(id: string, user: Partial<HospitalUser>): HospitalUser {
    this.init();
    this.users = this.users.map((u) => (u.id === id ? { ...u, ...user, id } : u));
    saveStorage(STORAGE_KEYS.USERS, this.users);
    const updated = this.users.find((u) => u.id === id);
    return updated!;
  }

  public deleteUser(id: string): HospitalUser {
    this.init();
    const found = this.users.find((u) => u.id === id);
    this.users = this.users.filter((u) => u.id !== id);
    saveStorage(STORAGE_KEYS.USERS, this.users);
    return found || { id, name: 'Deleted User', email: '', role: 'Staff', phone: '', department: '', joinDate: '', status: 'Inactive' };
  }

  // --- Vitals ---
  public getVitals(patientId: string, take = 12): Vital[] {
    this.init();
    const list = this.vitals
      .filter((v) => v.patientId === patientId)
      .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
    if (list.length > 0) return list.slice(-take);
    // If no vitals recorded yet for this patient, return a healthy default profile
    const now = new Date();
    return Array.from({ length: Math.min(take, 6) }).map((_, i) => ({
      id: `V_${patientId}_${i}`,
      patientId,
      heartRate: 72 + (i % 3) * 2,
      systolic: 120 + (i % 2) * 4,
      diastolic: 80 + (i % 2) * 2,
      spo2: 98 + (i % 2),
      temperatureC: 36.7 + (i % 2) * 0.2,
      recordedAt: new Date(now.getTime() - (5 - i) * 3600000).toISOString()
    }));
  }

  public recordVital(patientId: string, vital: Omit<Vital, 'id' | 'patientId' | 'recordedAt'>): Vital {
    this.init();
    const newVital: Vital = {
      ...vital,
      id: `V${Date.now()}`,
      patientId,
      recordedAt: new Date().toISOString()
    };
    this.vitals = [...this.vitals, newVital];
    saveStorage(STORAGE_KEYS.VITALS, this.vitals);
    return newVital;
  }

  // --- Dispensations ---
  public getDispensations(patientId?: string, take = 5): Dispensation[] {
    this.init();
    let list = [...this.dispensations];
    if (patientId) {
      list = list.filter((d) => d.patientId === patientId);
    }
    return list.slice(0, take);
  }
}

export const demoStore = new DemoStore();
