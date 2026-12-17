import { demoStore } from './demo-store';
import { MEDICINE_KNOWLEDGE_BASE } from './ai-medicine-knowledge';
import type { Appointment, Doctor, Invoice, Medicine, Ward } from '@/types/hospital';

export type AssistantDataOverrides = {
  medicines?: Medicine[];
  doctors?: Doctor[];
  wards?: Ward[];
  appointments?: Appointment[];
  invoices?: Invoice[];
};

export type AssistantResponse = {
  text: string;
  category: 'MEDICINE' | 'DOCTOR' | 'OPERATIONS' | 'GENERAL' | 'RESTRICTED';
  suggestions: string[];
  requiresVerification?: boolean;
  actionShortcut?: { label: string; action: string };
  structuredData?: Array<{ title: string; subtitle: string; badge?: string; badgeColor?: string }>;
  data?: any;
};

export type AssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  category?: string;
  relatedData?: any;
};

export class AiAssistantService {
  /**
   * Process a natural language question against HOPE Hospital database and approved reference catalog.
   */
  public static processQuery(rawQuery: string, userRole = 'ADMIN', dataOverrides?: AssistantDataOverrides): AssistantResponse {
    const q = rawQuery.trim().toLowerCase();
    const medicines = dataOverrides?.medicines && dataOverrides.medicines.length > 0 ? dataOverrides.medicines : demoStore.getMedicines();
    const doctors = dataOverrides?.doctors && dataOverrides.doctors.length > 0 ? dataOverrides.doctors : demoStore.getDoctors();
    const wards = dataOverrides?.wards && dataOverrides.wards.length > 0 ? dataOverrides.wards : demoStore.getWards();
    const appointments = dataOverrides?.appointments && dataOverrides.appointments.length > 0 ? dataOverrides.appointments : demoStore.getAppointments();
    const invoices = dataOverrides?.invoices && dataOverrides.invoices.length > 0 ? dataOverrides.invoices : demoStore.getInvoices();

    // 1. Role-based restrictions check
    if ((userRole === 'RECEPTIONIST' || userRole === 'STAFF') && (q.includes('profit') || q.includes('purchase cost') || q.includes('margin'))) {
      return {
        text: 'Access Restricted: Financial margin and wholesale purchase costs are restricted to Hospital Administration and Chief Pharmacist roles only.',
        category: 'RESTRICTED',
        suggestions: ['How many beds are free in ICU?', 'Which doctors are available today?']
      };
    }

    // -------------------------------------------------------------
    // CATEGORY A: MEDICINE INFORMATION
    // -------------------------------------------------------------
    if (q.includes('paracetamol')) {
      const liveMeds = medicines;
      const matchingMeds = liveMeds.filter((m) => {
        const key = m.name.toLowerCase().split(' ')[0];
        const ref = MEDICINE_KNOWLEDGE_BASE[key];
        return ref?.containsParacetamol || m.name.toLowerCase().includes('paracetamol') || m.description?.toLowerCase().includes('paracetamol');
      });

      return {
        text: `The following registered medicines in HOPE Hospital pharmacy contain **Paracetamol (Acetaminophen)**:`,
        category: 'MEDICINE',
        structuredData: matchingMeds.map((m) => ({
          title: m.name,
          subtitle: `${m.manufacturer} · Current Stock: ${m.quantity} ${m.unit || 'units'}`,
          badge: m.quantity <= m.reorderLevel ? 'Low Stock' : 'In Stock',
          badgeColor: m.quantity <= m.reorderLevel ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
        })),
        suggestions: ['What is the composition of Panadol?', 'What is the stock of Panadol?']
      };
    }

    // Check specific medicine generic or composition
    for (const [key, ref] of Object.entries(MEDICINE_KNOWLEDGE_BASE)) {
      if (q.includes(key) && (q.includes('generic') || q.includes('composition') || q.includes('what is') || q.includes('ingredient') || q.includes('formula'))) {
        return {
          text: `**${ref.brandName}** Information:\n\n• **Generic Name**: ${ref.genericName}\n• **Active Composition**: ${ref.composition}\n• **Therapeutic Class**: ${ref.therapeuticClass}\n• **Standard Indication**: ${ref.standardIndication}\n• **Clinical Precaution**: ${ref.standardPrecautions}`,
          category: 'MEDICINE',
          requiresVerification: ref.requiresPrescription,
          suggestions: [
            `What is the current stock of ${ref.brandName.split(' ')[0]}?`,
            `Show available brands of ${ref.genericName.split(' ')[0]}`
          ]
        };
      }
    }

    // Check brands of a generic
    if (q.includes('brand') || q.includes('alternative')) {
      for (const [key, ref] of Object.entries(MEDICINE_KNOWLEDGE_BASE)) {
        if (q.includes(key) || q.includes(ref.genericName.toLowerCase().split(' ')[0])) {
          return {
            text: `Registered Pakistani market brands for **${ref.genericName}** include:\n\n` +
              ref.availableBrandsInPakistan.map((b) => `• ${b}`).join('\n') +
              `\n\n*Note: Our in-house pharmacy currently stocks **${ref.brandName}**.*`,
            category: 'MEDICINE',
            suggestions: [`What is the stock of ${ref.brandName.split(' ')[0]}?`]
          };
        }
      }
    }

    // Check specific medicine stock
    if (q.includes('stock') || q.includes('quantity') || q.includes('available')) {
      const liveMeds = medicines;
      for (const med of liveMeds) {
        const root = med.name.toLowerCase().split(' ')[0];
        if (q.includes(root)) {
          const daysLeft = Math.round(med.quantity / 5);
          return {
            text: `**${med.name}** (${med.manufacturer}):\n\n• **Current Stock**: ${med.quantity} ${med.unit || 'units'}\n• **Reorder Level**: ${med.reorderLevel}\n• **Expiry Date**: ${med.expiryDate || 'N/A'}\n• **Estimated Supply**: ~${daysLeft} days remaining at typical consumption.`,
            category: 'MEDICINE',
            structuredData: [
              {
                title: med.name,
                subtitle: `Batch: ${med.batchNumber || 'PK-2025'} · Location: Central Pharmacy Shelf A-${med.id.slice(-2)}`,
                badge: med.quantity <= med.reorderLevel ? 'Low Stock' : 'Adequate',
                badgeColor: med.quantity <= med.reorderLevel ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }
            ],
            suggestions: ['Which medicines are approaching expiry?', 'Show low stock medicines']
          };
        }
      }
    }

    // Approaching expiry medicines
    if (q.includes('expir') || q.includes('shelf life')) {
      const liveMeds = medicines;
      const threeMonths = new Date();
      threeMonths.setMonth(threeMonths.getMonth() + 3);

      const expiring = liveMeds.filter((m) => {
        if (!m.expiryDate) return false;
        return new Date(m.expiryDate) < threeMonths;
      });

      if (expiring.length === 0) {
        return {
          text: 'Good news: No pharmaceutical products in the inventory are expiring within the next 90 days.',
          category: 'MEDICINE',
          suggestions: ['Show low stock medicines', 'How many beds in ICU?']
        };
      }

      return {
        text: `Found **${expiring.length} medicine(s)** approaching expiry within the next 3 months:`,
        category: 'MEDICINE',
        structuredData: expiring.map((m) => ({
          title: m.name,
          subtitle: `Batch ${m.batchNumber || 'N/A'} · ${m.quantity} ${m.unit || 'units'} remaining`,
          badge: `Expires ${m.expiryDate}`,
          badgeColor: 'bg-red-100 text-red-800'
        })),
        suggestions: ['Show low stock medicines', 'Generate pharmacy purchase draft']
      };
    }

    // -------------------------------------------------------------
    // CATEGORY B: DOCTOR & DEPARTMENT INFORMATION
    // -------------------------------------------------------------
    if (q.includes('cardiolog') || q.includes('heart')) {
      const cardiologists = doctors.filter((d) => d.specialization.toLowerCase().includes('cardio'));
      return {
        text: `We have **${cardiologists.length} Cardiologist(s)** on the medical panel at HOPE Hospital:`,
        category: 'DOCTOR',
        structuredData: cardiologists.map((d) => ({
          title: d.name,
          subtitle: `${d.qualification} · Consultation Fee: Rs. ${d.consultationFee}`,
          badge: d.availability === 'yes' ? 'Available Today' : 'On Leave / Off-Duty',
          badgeColor: d.availability === 'yes' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
        })),
        suggestions: ['Show appointments for Dr. Muhammad Tariq', 'Show orthopedic doctors']
      };
    }

    if (q.includes('orthopedic') || q.includes('bone') || q.includes('joint')) {
      const orthoDocs = doctors.filter((d) => d.specialization.toLowerCase().includes('ortho'));
      return {
        text: `Orthopedic cases are managed by our **Department of Orthopedics & Trauma Surgery**:`,
        category: 'DOCTOR',
        structuredData: orthoDocs.map((d) => ({
          title: d.name,
          subtitle: `${d.qualification} · Fee: Rs. ${d.consultationFee} · Room 204 OPD`,
          badge: d.availability === 'yes' ? 'Available Today' : 'Off-Duty',
          badgeColor: d.availability === 'yes' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
        })),
        suggestions: ['Show available appointment slots for tomorrow', 'Which cardiologists are available today?']
      };
    }

    if (q.includes('fee') || q.includes('charge') || q.includes('cost')) {
      const matchedDoc = doctors.find((d) => q.includes(d.name.toLowerCase().split(' ')[1] || ''));
      if (matchedDoc) {
        return {
          text: `**${matchedDoc.name}** (${matchedDoc.specialization}):\n\n• **Consultation Fee**: Rs. ${matchedDoc.consultationFee}\n• **Qualification**: ${matchedDoc.qualification}\n• **License**: ${matchedDoc.licenseNumber || 'PMDC Verified'}\n• **Availability Status**: ${matchedDoc.availability === 'yes' ? 'Available' : 'Currently Unavailable'}.`,
          category: 'DOCTOR',
          suggestions: ['Book an appointment', 'Show all doctors']
        };
      }
    }

    if (q.includes('doctor') && (q.includes('available') || q.includes('today') || q.includes('afternoon'))) {
      const availableDocs = doctors.filter((d) => d.availability === 'yes');
      return {
        text: `**${availableDocs.length} doctor(s)** are currently marked available today across OPD clinics:`,
        category: 'DOCTOR',
        structuredData: availableDocs.map((d) => ({
          title: d.name,
          subtitle: `${d.specialization} · Fee: Rs. ${d.consultationFee}`,
          badge: 'Available',
          badgeColor: 'bg-emerald-100 text-emerald-800'
        })),
        suggestions: ['Show today appointments', 'Available beds in ICU']
      };
    }

    if (q.includes('slot') || q.includes('tomorrow') || q.includes('schedule')) {
      const today = new Date().toISOString().slice(0, 10);
      const tomorrowDate = new Date();
      tomorrowDate.setDate(tomorrowDate.getDate() + 1);
      const tomorrow = tomorrowDate.toISOString().slice(0, 10);

      const tomorrowApts = appointments.filter((a) => a.date === tomorrow);
      return {
        text: `For tomorrow (${tomorrowDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}), there are **${tomorrowApts.length} booked appointment(s)**. Open clinic slots are available between 10:00 AM – 01:00 PM and 03:00 PM – 06:00 PM.`,
        category: 'DOCTOR',
        structuredData: tomorrowApts.map((a) => ({
          title: `${a.time} — ${a.patientName}`,
          subtitle: `With ${a.doctorName} (${a.type || 'In-Person'})`,
          badge: a.status,
          badgeColor: a.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
        })),
        suggestions: ['How many appointments scheduled today?', 'Which appointments are pending?']
      };
    }

    // -------------------------------------------------------------
    // CATEGORY C: HOSPITAL OPERATIONS
    // -------------------------------------------------------------
    if (q.includes('icu') || q.includes('bed') || q.includes('ward')) {
      const icu = wards.find((w) => w.name.toLowerCase().includes('icu') || w.name.toLowerCase().includes('intensive'));
      const totalBeds = wards.reduce((s, w) => s + w.totalBeds, 0);
      const totalOccupied = wards.reduce((s, w) => s + w.occupiedBeds, 0);

      if (q.includes('icu') && icu) {
        const free = icu.totalBeds - icu.occupiedBeds;
        return {
          text: `**Intensive Care Unit (ICU) Status**:\n\n• **Total Beds**: ${icu.totalBeds}\n• **Occupied Beds**: ${icu.occupiedBeds}\n• **Available Free Beds**: **${free} beds** (${Math.round((icu.occupiedBeds / icu.totalBeds) * 100)}% occupancy).`,
          category: 'OPERATIONS',
          structuredData: [
            {
              title: icu.name,
              subtitle: `${free} beds available for emergency admission`,
              badge: free <= 1 ? 'High Critical Load' : 'Available',
              badgeColor: free <= 1 ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
            }
          ],
          suggestions: ['Show all ward occupancies', 'How many appointments today?']
        };
      }

      return {
        text: `Overall Inpatient Capacity across HOPE Hospital:\n\n• **Total Beds**: ${totalBeds}\n• **Occupied Beds**: ${totalOccupied}\n• **Total Free Beds**: **${totalBeds - totalOccupied} beds** (${Math.round((totalOccupied / totalBeds) * 100)}% overall occupancy).`,
        category: 'OPERATIONS',
        structuredData: wards.map((w) => ({
          title: w.name,
          subtitle: `${w.occupiedBeds} of ${w.totalBeds} beds occupied`,
          badge: `${w.totalBeds - w.occupiedBeds} Free`,
          badgeColor: w.occupiedBeds / w.totalBeds >= 0.85 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
        })),
        suggestions: ['How many beds in ICU?', 'How many appointments scheduled today?']
      };
    }

    if (q.includes('appointment') && (q.includes('today') || q.includes('how many'))) {
      const today = new Date().toISOString().slice(0, 10);
      const apts = appointments.filter((a) => a.date === today);
      const pending = apts.filter((a) => a.status === 'Pending').length;
      const confirmed = apts.filter((a) => a.status === 'Confirmed').length;
      const completed = apts.filter((a) => a.status === 'Completed').length;

      return {
        text: `Today there are **${apts.length} appointments scheduled**:\n\n• **Confirmed**: ${confirmed}\n• **Pending**: ${pending}\n• **Completed**: ${completed}`,
        category: 'OPERATIONS',
        structuredData: apts.map((a) => ({
          title: `${a.time} · ${a.patientName}`,
          subtitle: `Dr. ${a.doctorName} · ${a.notes || 'Routine checkup'}`,
          badge: a.status,
          badgeColor: a.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
        })),
        suggestions: ['Which appointments are pending?', 'Which invoices remain unpaid?']
      };
    }

    if (q.includes('pending')) {
      const pendingApts = appointments.filter((a) => a.status === 'Pending');
      return {
        text: `There are currently **${pendingApts.length} pending appointment(s)** requiring confirmation:`,
        category: 'OPERATIONS',
        structuredData: pendingApts.map((a) => ({
          title: `${a.date} at ${a.time} — ${a.patientName}`,
          subtitle: `With ${a.doctorName} (${a.type || 'In-Person'})`,
          badge: 'Pending Confirmation',
          badgeColor: 'bg-amber-100 text-amber-800'
        })),
        suggestions: ['Send automated WhatsApp reminder', 'How many appointments scheduled today?']
      };
    }

    if (q.includes('unpaid') || q.includes('invoice') || q.includes('billing')) {
      const unpaid = invoices.filter((i) => i.status === 'UNPAID');
      const totalUnpaid = unpaid.reduce((s, i) => s + i.total, 0);

      return {
        text: `There are **${unpaid.length} unpaid invoices** totaling **Rs. ${totalUnpaid.toLocaleString()}**:`,
        category: 'OPERATIONS',
        structuredData: unpaid.map((i) => ({
          title: `${i.invoiceNo} · ${i.patientName}`,
          subtitle: `Date: ${i.date} · Items: ${i.items.length}`,
          badge: `Rs. ${i.total.toLocaleString()}`,
          badgeColor: 'bg-red-100 text-red-800'
        })),
        suggestions: ['Send payment reminders via WhatsApp', 'How many beds in ICU?']
      };
    }

    if (q.includes('alert') || q.includes('shortage') || q.includes('low stock')) {
      const low = medicines.filter((m) => m.quantity <= m.reorderLevel);

      return {
        text: `Current Pharmacy Inventory Alerts:\n\n• **${low.length} product(s) below reorder threshold**:`,
        category: 'OPERATIONS',
        structuredData: low.map((m) => ({
          title: m.name,
          subtitle: `Current Stock: ${m.quantity} · Reorder Threshold: ${m.reorderLevel} · ${m.manufacturer}`,
          badge: 'Critical Reorder',
          badgeColor: 'bg-red-100 text-red-800'
        })),
        suggestions: ['Which medicines are approaching expiry?', 'Generate pharmacy purchase draft']
      };
    }

    // -------------------------------------------------------------
    // DEFAULT FALLBACK (With clear medical disclaimer)
    // -------------------------------------------------------------
    return {
      text: `I searched the HOPE Hospital internal catalog, clinical roster, and active operations database for: *"${rawQuery}"*.\n\nSpecific hospital records matching your exact phrase were not found. For specialized medical formulas, compounding instructions, or off-label clinical guidance, please consult the Chief Pharmacist or On-Duty Medical Registrar directly.`,
      category: 'GENERAL',
      requiresVerification: true,
      suggestions: [
        'Which cardiologists are available today?',
        'What is the generic name of Panadol?',
        'How many beds are available in ICU?',
        'Show current pharmacy inventory alerts',
        'Which appointments are pending?'
      ]
    };
  }
}
