import type { Appointment, HospitalCommunication, CommunicationTriggerType, Patient } from '@/types/hospital';
import { demoStore } from './demo-store';

export type CommunicationTriggerConfig = {
  id: CommunicationTriggerType;
  title: string;
  description: string;
  channel: 'WHATSAPP' | 'SMS';
  templateEN: string;
  templateUR: string;
};

export const COMMUNICATION_TRIGGERS: Record<CommunicationTriggerType, CommunicationTriggerConfig> = {
  APPOINTMENT_CONFIRMATION: {
    id: 'APPOINTMENT_CONFIRMATION',
    title: 'Appointment Confirmation',
    description: 'Triggered immediately when an appointment is scheduled.',
    channel: 'WHATSAPP',
    templateEN: 'Dear {{patientName}}, your appointment with {{doctorName}} at HOPE Hospital & Medical Centre Karachi is confirmed for {{appointmentDate}} at {{appointmentTime}}. Please arrive 15 minutes before your slot.',
    templateUR: 'محترم {{patientName}}، ہوپ ہسپتال کراچی میں {{doctorName}} کے ساتھ آپ کی اپائنٹمنٹ {{appointmentDate}} کو {{appointmentTime}} بجے تصدیق ہو گئی ہے۔ براہ کرم وقت سے 15 منٹ قبل تشریف لائیں۔'
  },
  APPOINTMENT_REMINDER_24H: {
    id: 'APPOINTMENT_REMINDER_24H',
    title: '24-Hour Prior Reminder',
    description: 'Automated notification sent 24 hours before consultation.',
    channel: 'WHATSAPP',
    templateEN: 'Reminder from HOPE Hospital: You have an upcoming consultation with {{doctorName}} tomorrow, {{appointmentDate}} at {{appointmentTime}}. Reply 1 to CONFIRM, 2 to RESCHEDULE, or 3 to CANCEL.',
    templateUR: 'ہوپ ہسپتال ریمائنڈر: کل {{appointmentDate}} کو {{appointmentTime}} بجے {{doctorName}} کے ساتھ آپ کا چیک اپ ہے۔ تصدیق کیلئے 1، وقت بدلنے کیلئے 2، یا منسوخ کرنے کیلئے 3 لکھ کر بھیجیں۔'
  },
  APPOINTMENT_RESCHEDULED: {
    id: 'APPOINTMENT_RESCHEDULED',
    title: 'Rescheduling Notice',
    description: 'Dispatched when appointment date or time is modified.',
    channel: 'WHATSAPP',
    templateEN: 'Dear {{patientName}}, your consultation with {{doctorName}} has been rescheduled to {{appointmentDate}} at {{appointmentTime}}. If this slot does not suit you, please let us know.',
    templateUR: 'محترم {{patientName}}، {{doctorName}} کے ساتھ آپ کا وقت اب {{appointmentDate}} کو {{appointmentTime}} بجے کر دیا گیا ہے۔ کسی مسئلے کی صورت میں رابطہ کریں۔'
  },
  APPOINTMENT_CANCELLED: {
    id: 'APPOINTMENT_CANCELLED',
    title: 'Cancellation Alert',
    description: 'Dispatched upon cancellation by clinic or patient.',
    channel: 'SMS',
    templateEN: 'Dear {{patientName}}, your appointment with {{doctorName}} on {{appointmentDate}} has been cancelled. To re-book, please call (021) 3587-9000.',
    templateUR: 'محترم {{patientName}}، {{doctorName}} کے ساتھ {{appointmentDate}} کی اپائنٹمنٹ منسوخ کر دی گئی ہے۔ دوبارہ بکنگ کیلئے (021) 3587-9000 پر رابطہ کریں۔'
  },
  MISSED_APPOINTMENT_FOLLOWUP: {
    id: 'MISSED_APPOINTMENT_FOLLOWUP',
    title: 'Missed Slot Follow-up',
    description: 'Sent when patient misses a booked outpatient consultation.',
    channel: 'WHATSAPP',
    templateEN: 'We missed you today at HOPE Hospital. Your health is our priority. Would you like to reschedule your consultation with {{doctorName}} for later this week?',
    templateUR: 'آج آپ ہوپ ہسپتال تشریف نہیں لا سکے۔ کیا آپ اس ہفتے {{doctorName}} کے ساتھ دوبارہ وقت لینا چاہتے ہیں؟ برائے مہربانی جواب دیں۔'
  },
  LAB_REPORT_READY: {
    id: 'LAB_REPORT_READY',
    title: 'Diagnostic Report Ready',
    description: 'Sent when Pathology or Radiology results are verified.',
    channel: 'WHATSAPP',
    templateEN: 'Dear {{patientName}}, your diagnostic lab results ({{testName}}) from HOPE Hospital Laboratory are now ready for collection at the main OPD counter.',
    templateUR: 'محترم {{patientName}}، ہوپ ہسپتال لیبارٹری سے آپ کی ٹیسٹ رپورٹ تیار ہے۔ آپ مین کاؤنٹر سے رپورٹ حاصل کر سکتے ہیں۔'
  },
  FOLLOWUP_REMINDER: {
    id: 'FOLLOWUP_REMINDER',
    title: 'Clinical Follow-up Notice',
    description: 'Dispatched for post-operative or chronic medication review.',
    channel: 'WHATSAPP',
    templateEN: 'Dear {{patientName}}, your doctor recommended a clinical follow-up visit this week. Reply to select a convenient morning or evening slot.',
    templateUR: 'محترم {{patientName}}، ڈاکٹر صاحب نے اس ہفتے دوبارہ معائنے کا مشورہ دیا ہے۔ اپنے وقت کے انتخاب کیلئے جواب دیں۔'
  },
  PAYMENT_REMINDER: {
    id: 'PAYMENT_REMINDER',
    title: 'Invoice & Billing Notice',
    description: 'Sent for pending OPD/IPD invoices.',
    channel: 'SMS',
    templateEN: 'HOPE Hospital Billing: Invoice for PKR 4,500 is currently pending for patient {{patientName}}. Please clear at the cash counter or via online portal.',
    templateUR: 'ہوپ ہسپتال بلنگ: مریض {{patientName}} کا بل واجب الادا ہے۔ برائے مہربانی کاؤنٹر یا آن لائن کلیئر فرمائیں۔'
  },
  POST_DISCHARGE_CHECK: {
    id: 'POST_DISCHARGE_CHECK',
    title: 'Post-Discharge Recovery Check',
    description: 'Sent 48 hours after patient discharge from ward.',
    channel: 'WHATSAPP',
    templateEN: 'HOPE Hospital Patient Care: Hope you are recovering well, {{patientName}}. If you experience high fever, wound redness, or severe pain, contact our 24/7 helpline immediately.',
    templateUR: 'ہوپ ہسپتال: امید ہے آپ خیریت سے ہیں۔ اگر بخار یا زیادہ درد محسوس ہو تو فوری طور پر ہماری ہیلپ لائن پر رابطہ کریں۔'
  },
  PREVENTIVE_HEALTH_RECALL: {
    id: 'PREVENTIVE_HEALTH_RECALL',
    title: 'Preventive Health Check Recall',
    description: 'Dispatched for routine checkups and diabetic/cardiac panels.',
    channel: 'WHATSAPP',
    templateEN: 'Dear {{patientName}}, it has been 6 months since your last comprehensive checkup. Protect your wellbeing with HOPE Hospital discounted executive screening packages.',
    templateUR: 'محترم {{patientName}}، آپ کے آخری جامع معائنے کو 6 ماہ ہو چکے ہیں۔ ہوپ ہسپتال کے خصوصی ہیلتھ پیکج سے فائدہ اٹھائیں۔'
  }
};

const STORAGE_KEY = 'hope_patient_communications';

export class PatientCommunicationService {
  public static getAllCommunications(): HospitalCommunication[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // fallback
    }
    const initial = this.generateInitialCommunications();
    this.saveCommunications(initial);
    return initial;
  }

  public static getCommunications(): HospitalCommunication[] {
    return this.getAllCommunications();
  }

  public static saveCommunications(comms: HospitalCommunication[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(comms));
    } catch {
      // fallback
    }
  }

  public static formatTemplate(template: string, vars: Record<string, string | undefined>): string {
    let result = template;
    for (const [k, v] of Object.entries(vars)) {
      result = result.replace(new RegExp(`{{${k}}}`, 'g'), v || '');
    }
    return result;
  }

  public static triggerCommunication(
    patientId: string,
    triggerType: CommunicationTriggerType,
    variables: Record<string, string | undefined> = {},
    language: 'EN' | 'UR' = 'EN',
    patientOverride?: Patient
  ): HospitalCommunication {
    const list = this.getAllCommunications();
    const patient = patientOverride || demoStore.getPatients().find((p) => p.id === patientId);
    const trigger = COMMUNICATION_TRIGGERS[triggerType] || COMMUNICATION_TRIGGERS.APPOINTMENT_CONFIRMATION;

    const mergedVars = {
      patientName: patient?.name || 'Valued Patient',
      doctorName: variables.doctorName || 'Dr. Tariq Khan',
      appointmentDate: variables.appointmentDate || 'Tomorrow',
      appointmentTime: variables.appointmentTime || '11:00 AM',
      testName: variables.testName || 'Complete Blood Count (CBC)',
      medicineName: variables.medicineName || 'Augmentin 625mg',
      dosage: variables.dosage || '1 tablet twice daily'
    };

    const template = language === 'UR' ? trigger.templateUR : trigger.templateEN;
    const content = this.formatTemplate(template, mergedVars);

    const newComm: HospitalCommunication = {
      id: `COMM_${Date.now()}`,
      patientId: patient?.id || patientId,
      patientName: patient?.name || 'Tariq Mehmood',
      patientPhone: patient?.contact || '+92 300 2345678',
      channel: trigger.channel,
      triggerType,
      language,
      messageContent: content,
      messageText: content,
      status: 'DELIVERED',
      scheduledAt: new Date().toISOString(),
      sentAt: new Date().toISOString()
    };

    list.unshift(newComm);
    this.saveCommunications(list);
    return newComm;
  }

  public static simulatePatientReply(
    commId: string,
    replyText: string
  ): HospitalCommunication | null {
    const list = this.getAllCommunications();
    const comm = list.find((c) => c.id === commId);
    if (!comm) return null;

    comm.status = 'REPLIED';
    comm.patientReply = replyText;
    comm.replyReceivedAt = new Date().toISOString();

    // AI Intent Classification
    const lower = replyText.toLowerCase();
    if (lower.includes('cancel') || lower.includes('nahi') || lower.includes('cannot') || lower.includes('3')) {
      comm.intent = 'CANCELLATION';
      comm.intentConfidence = 0.96;
    } else if (lower.includes('reschedule') || lower.includes('shift') || lower.includes('tomorrow') || lower.includes('change') || lower.includes('2')) {
      comm.intent = 'RESCHEDULE_REQUEST';
      comm.intentConfidence = 0.92;
    } else if (lower.includes('fee') || lower.includes('cost') || lower.includes('price') || lower.includes('how much') || lower.includes('?')) {
      comm.intent = 'CLINICAL_QUERY';
      comm.intentConfidence = 0.89;
    } else {
      comm.intent = 'CONFIRMATION';
      comm.intentConfidence = 0.98;
    }

    this.saveCommunications(list);
    return comm;
  }

  private static generateInitialCommunications(): HospitalCommunication[] {
    const now = new Date();
    const isoToday = now.toISOString().slice(0, 10);

    return [
      {
        id: 'COMM_101',
        patientId: 'P001',
        patientName: 'Tariq Mehmood',
        patientPhone: '+92 300 2345678',
        channel: 'WHATSAPP',
        triggerType: 'APPOINTMENT_REMINDER_24H',
        language: 'EN',
        messageContent: 'Reminder from HOPE Hospital: You have an upcoming consultation with Dr. Muhammad Tariq tomorrow, 2026-11-10 at 10:30 AM. Reply 1 to CONFIRM, 2 to RESCHEDULE, or 3 to CANCEL.',
        messageText: 'Reminder from HOPE Hospital: You have an upcoming consultation with Dr. Muhammad Tariq tomorrow, 2026-11-10 at 10:30 AM. Reply 1 to CONFIRM, 2 to RESCHEDULE, or 3 to CANCEL.',
        status: 'REPLIED',
        scheduledAt: new Date(now.getTime() - 7200000).toISOString(),
        sentAt: new Date(now.getTime() - 7100000).toISOString(),
        patientReply: '1. Yes, I will attend the appointment tomorrow on time. Shukriya.',
        replyReceivedAt: new Date(now.getTime() - 5400000).toISOString(),
        intent: 'CONFIRMATION',
        intentConfidence: 0.98
      },
      {
        id: 'COMM_102',
        patientId: 'P002',
        patientName: 'Bibi Zainab',
        patientPhone: '+92 321 3456789',
        channel: 'WHATSAPP',
        triggerType: 'APPOINTMENT_CONFIRMATION',
        language: 'UR',
        messageContent: 'محترم Bibi Zainab، ہوپ ہسپتال کراچی میں Dr. Ayesha Siddiqui کے ساتھ آپ کی اپائنٹمنٹ 2026-11-10 کو 11:15 AM بجے تصدیق ہو گئی ہے۔ براہ کرم وقت سے 15 منٹ قبل تشریف لائیں۔',
        messageText: 'محترم Bibi Zainab، ہوپ ہسپتال کراچی میں Dr. Ayesha Siddiqui کے ساتھ آپ کی اپائنٹمنٹ 2026-11-10 کو 11:15 AM بجے تصدیق ہو گئی ہے۔ براہ کرم وقت سے 15 منٹ قبل تشریف لائیں۔',
        status: 'DELIVERED',
        scheduledAt: new Date(now.getTime() - 14400000).toISOString(),
        sentAt: new Date(now.getTime() - 14350000).toISOString()
      },
      {
        id: 'COMM_103',
        patientId: 'P003',
        patientName: 'Abdul Rasheed',
        patientPhone: '+92 333 4567890',
        channel: 'WHATSAPP',
        triggerType: 'LAB_REPORT_READY',
        language: 'EN',
        messageContent: 'Dear Abdul Rasheed, your diagnostic lab results (Complete Blood Count (CBC)) from HOPE Hospital Laboratory are now ready for collection at the main OPD counter.',
        messageText: 'Dear Abdul Rasheed, your diagnostic lab results (Complete Blood Count (CBC)) from HOPE Hospital Laboratory are now ready for collection at the main OPD counter.',
        status: 'DELIVERED',
        scheduledAt: new Date(now.getTime() - 28800000).toISOString(),
        sentAt: new Date(now.getTime() - 28700000).toISOString()
      }
    ];
  }
}
