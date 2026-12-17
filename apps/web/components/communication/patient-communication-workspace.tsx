'use client';

import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  RefreshCw,
  User,
  CheckCircle2,
  X
} from 'lucide-react';
import {
  PatientCommunicationService,
  COMMUNICATION_TRIGGERS
} from '@/lib/patient-communication-service';
import type { Appointment, HospitalCommunication, CommunicationTriggerType, Patient } from '@/types/hospital';
import { hospitalApi } from '@/lib/api';
import { demoStore } from '@/lib/demo-store';

interface PatientCommunicationWorkspaceProps {
  embedded?: boolean;
  onCommunicationsChange?: (items: HospitalCommunication[]) => void;
}

export function PatientCommunicationWorkspace({
  embedded = false,
  onCommunicationsChange
}: PatientCommunicationWorkspaceProps = {}) {
  const [communications, setCommunications] = useState<HospitalCommunication[]>([]);
  const [selectedTrigger, setSelectedTrigger] = useState<CommunicationTriggerType>('APPOINTMENT_CONFIRMATION');
  const [selectedLanguage, setSelectedLanguage] = useState<'EN' | 'UR'>('EN');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [filterChannel, setFilterChannel] = useState<'ALL' | 'WHATSAPP' | 'SMS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSimulating, setIsSimulating] = useState(false);
  const [customReplyText, setCustomReplyText] = useState('');
  const [activeMessageForReply, setActiveMessageForReply] = useState<HospitalCommunication | null>(null);
  const [notificationBanner, setNotificationBanner] = useState<string | null>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const loadData = () => {
    const list = PatientCommunicationService.getAllCommunications();
    setCommunications(list);
    onCommunicationsChange?.(list);
  };

  useEffect(() => {
    loadData();
    Promise.allSettled([hospitalApi.patients(), hospitalApi.appointments()])
      .then(([pts, apts]) => {
        const loadedPatients = pts.status === 'fulfilled' && pts.value.length > 0 ? pts.value : demoStore.getPatients();
        const loadedAppointments = apts.status === 'fulfilled' && apts.value.length > 0 ? apts.value : demoStore.getAppointments();
        setPatients(loadedPatients);
        setAppointments(loadedAppointments);
        if (loadedPatients.length > 0) {
          setSelectedPatientId(loadedPatients[0].id);
        }
      })
      .catch(() => {
        setPatients(demoStore.getPatients());
        setAppointments(demoStore.getAppointments());
      });
  }, []);

  const triggerConfig = COMMUNICATION_TRIGGERS[selectedTrigger];
  const selectedPatient = patients.find((p) => p.id === selectedPatientId) || patients[0];
  const patientAppointment = appointments.find((a) => a.patientId === selectedPatient?.id) || appointments[0];

  const previewText = triggerConfig
    ? PatientCommunicationService.formatTemplate(
        selectedLanguage === 'EN' ? triggerConfig.templateEN : triggerConfig.templateUR,
        {
          patientName: selectedPatient?.name || 'Tariq Mehmood',
          doctorName: patientAppointment?.doctorName || 'Dr. Tariq Khan',
          appointmentDate: patientAppointment?.date || 'Tomorrow',
          appointmentTime: patientAppointment?.time || '10:00 AM',
          medicineName: 'Augmentin 625mg',
          dosage: '1 tablet twice daily after meals',
          testName: 'Complete Blood Count (CBC)'
        }
      )
    : '';

  const handleSimulateDispatch = () => {
    if (!selectedPatient) return;
    setIsSimulating(true);

    setTimeout(() => {
      PatientCommunicationService.triggerCommunication(
        selectedPatient.id,
        selectedTrigger,
        {
          doctorName: patientAppointment?.doctorName,
          appointmentDate: patientAppointment?.date,
          appointmentTime: patientAppointment?.time,
          medicineName: 'Augmentin 625mg',
          dosage: '1 tablet twice daily after meals'
        },
        selectedLanguage,
        selectedPatient
      );

      loadData();
      setIsSimulating(false);
      setNotificationBanner(`Automated ${triggerConfig.channel} message dispatched to ${selectedPatient.name} (${selectedPatient.contact}).`);

      setTimeout(() => setNotificationBanner(null), 4000);
    }, 600);
  };

  const handleSimulateInboundReply = (messageId: string, replyContent?: string) => {
    const text = replyContent || customReplyText;
    if (!text.trim()) return;

    const updated = PatientCommunicationService.simulatePatientReply(messageId, text);
    if (updated) {
      loadData();
      setActiveMessageForReply(null);
      setCustomReplyText('');
      setNotificationBanner(`Inbound reply processed — classified as ${updated.intent} (${Math.round((updated.intentConfidence || 0.9) * 100)}% confidence).`);
      setTimeout(() => setNotificationBanner(null), 5000);
    }
  };

  const filteredCommunications = communications.filter((comm) => {
    if (filterChannel !== 'ALL' && comm.channel !== filterChannel) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        comm.patientName.toLowerCase().includes(q) ||
        comm.patientPhone.toLowerCase().includes(q) ||
        comm.messageContent.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalSent = communications.length;
  const totalDelivered = communications.filter((c) => c.status === 'DELIVERED' || c.status === 'READ' || c.status === 'REPLIED').length;
  const totalReplied = communications.filter((c) => c.status === 'REPLIED').length;
  const deliveryRate = totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 100;

  return (
    <div className="space-y-4">
      {!embedded && (
        <>
          <div className="bg-white border border-blue-200 border-l-4 border-l-blue-600 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#263548]">Patient Communications</h2>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                    Simulated Automation
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Automates appointment confirmations, 24-hour reminders, rescheduling/cancellation notifications, and patient follow-ups in English and Urdu.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Total Dispatches</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{totalSent}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">WhatsApp &amp; SMS</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Delivery Rate</p>
              <p className="text-2xl font-bold text-[#25845B] mt-1">{deliveryRate}%</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{totalDelivered} delivered</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Patient Replies</p>
              <p className="text-2xl font-bold text-[#263548] mt-1">{totalReplied}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Intent classified</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Active Workflows</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{Object.keys(COMMUNICATION_TRIGGERS).length}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">English &amp; Urdu triggers</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { title: 'Appointment Confirmations', detail: 'Instant booking confirmation on WhatsApp' },
              { title: 'Appointment Reminders', detail: 'Automated 24-hour pre-visit attendance notice' },
              { title: 'Rescheduling & Cancellations', detail: 'Immediate slot update & cancellation alert' },
              { title: 'Patient Follow-ups', detail: 'Missed-visit recall & lab readiness outreach' }
            ].map((item) => (
              <div key={item.title} className="bg-blue-50/40 border border-blue-200/80 rounded-lg px-3.5 py-3">
                <p className="text-xs font-semibold text-blue-950">{item.title}</p>
                <p className="text-[11px] text-slate-600 mt-0.5">{item.detail}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {notificationBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {notificationBanner}
          </span>
          <button
            type="button"
            onClick={() => setNotificationBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Message Simulator & Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-[#263548]">Communication Simulator &amp; Preview</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Test bilingual templates with live patient records before dispatching to the activity log.
              </p>
            </div>

            <div className="space-y-3.5 mt-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Trigger Event
                </label>
                <select
                  value={selectedTrigger}
                  onChange={(e) => setSelectedTrigger(e.target.value as CommunicationTriggerType)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-md px-3 py-2 text-[#263548] focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7]"
                >
                  {Object.entries(COMMUNICATION_TRIGGERS).map(([key, trigger]) => (
                    <option key={key} value={key}>
                      [{trigger.channel}] {trigger.title}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">{triggerConfig.description}</p>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Recipient Patient
                </label>
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-md px-3 py-2 text-[#263548] focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7]"
                >
                  {patients.map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.name} ({pat.contact}) — {pat.address?.split(',')[0] || 'Karachi'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Message Language
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedLanguage('EN')}
                    className={`py-2 px-3 text-xs font-medium rounded-md border transition ${
                      selectedLanguage === 'EN'
                        ? 'bg-[#2457A7] text-white border-[#2457A7]'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLanguage('UR')}
                    className={`py-2 px-3 text-xs font-medium rounded-md border transition ${
                      selectedLanguage === 'UR'
                        ? 'bg-[#2457A7] text-white border-[#2457A7]'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Urdu (اردو)
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-slate-700">Message Preview</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    {triggerConfig.channel}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-[#263548] leading-relaxed whitespace-pre-wrap font-sans">
                  {previewText}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSimulateDispatch}
                disabled={isSimulating || !selectedPatient}
                className="w-full py-2 px-4 bg-[#2457A7] hover:bg-[#1d4685] text-white rounded-md text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSimulating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending Simulation...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Dispatch Simulated Notification</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {activeMessageForReply && (
            <div className="bg-white border border-amber-300 rounded-lg p-4">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
                <span className="text-xs font-semibold text-[#263548]">
                  Simulate Inbound Reply — {activeMessageForReply.patientName}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveMessageForReply(null)}
                  className="text-slate-400 hover:text-slate-700 p-0.5"
                  aria-label="Close reply simulator"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-[11px] text-slate-500 mb-2">
                Select a sample patient response or enter a custom reply to test automated intent classification:
              </p>

              <div className="space-y-1.5 mb-3">
                {[
                  'Yes, I will definitely attend the consultation on time.',
                  'Please cancel my appointment, I have high fever today.',
                  'Can I reschedule my appointment for tomorrow afternoon?',
                  'What is the doctor consultation fee for Dr. Tariq?'
                ].map((sample, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSimulateInboundReply(activeMessageForReply.id, sample)}
                    className="w-full text-left text-xs bg-slate-50 hover:bg-[#EAF2FB] border border-slate-200 rounded-md px-2.5 py-2 text-slate-700 transition"
                  >
                    &ldquo;{sample}&rdquo;
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Write a custom patient reply..."
                  value={customReplyText}
                  onChange={(e) => setCustomReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSimulateInboundReply(activeMessageForReply.id)}
                  className="flex-1 text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7]"
                />
                <button
                  type="button"
                  onClick={() => handleSimulateInboundReply(activeMessageForReply.id)}
                  disabled={!customReplyText.trim()}
                  className="px-3 py-1.5 bg-[#2457A7] hover:bg-[#1d4685] text-white text-xs font-semibold rounded-md disabled:opacity-40"
                >
                  Send Reply
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Recent Executions & Delivery Activity Log */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#263548]">Recent Executions &amp; Delivery Log</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Outgoing automated notifications, delivery states, and classified patient replies.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-slate-50 text-[11px]">
                {(['ALL', 'WHATSAPP', 'SMS'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setFilterChannel(ch)}
                    className={`px-2.5 py-1 rounded font-medium transition ${
                      filterChannel === ch ? 'bg-white text-[#2457A7] border border-slate-200' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {ch === 'ALL' ? 'All' : ch === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadData}
                className="p-1.5 text-slate-500 hover:text-[#2457A7] hover:bg-slate-100 rounded-md border border-slate-200 transition"
                title="Refresh activity log"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
            <input
              type="text"
              placeholder="Filter logs by patient name, phone, or message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7] text-[#263548]"
            />
          </div>

          <div className="flex-1 overflow-y-auto max-h-[540px] divide-y divide-slate-200">
            {filteredCommunications.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <MessageSquare className="w-8 h-8 mx-auto stroke-1 mb-2 opacity-50" />
                <p className="text-xs">No workflow executions match the current filter.</p>
              </div>
            ) : (
              filteredCommunications.map((comm) => (
                <div key={comm.id} className="p-4 space-y-2 hover:bg-slate-50/50 transition">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#263548]">{comm.patientName}</span>
                        <span className="text-[11px] text-slate-500 font-mono">{comm.patientPhone}</span>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {comm.channel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {COMMUNICATION_TRIGGERS[comm.triggerType as CommunicationTriggerType]?.title || comm.triggerType}
                        {' · '}
                        {new Date(comm.sentAt || comm.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                          comm.status === 'REPLIED'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : comm.status === 'READ'
                            ? 'bg-blue-50 text-[#2457A7] border-blue-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {comm.status === 'REPLIED' ? 'Replied' : comm.status === 'READ' ? 'Read' : 'Delivered'}
                      </span>

                      {comm.status !== 'REPLIED' && (
                        <button
                          type="button"
                          onClick={() => setActiveMessageForReply(comm)}
                          className="text-[11px] font-medium text-[#2457A7] hover:bg-[#EAF2FB] px-2 py-0.5 rounded border border-[#2457A7]/30 transition"
                        >
                          Simulate Reply
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-md border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                    {comm.messageContent}
                  </div>

                  {comm.patientReply && (
                    <div className="pl-3 border-l-2 border-[#2A9D8F] bg-slate-50/70 p-2.5 rounded-r-md space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-[#263548] flex items-center gap-1">
                          <User className="w-3 h-3 text-[#2A9D8F]" /> Inbound Patient Reply
                        </span>
                        {comm.replyReceivedAt && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(comm.replyReceivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-800">&ldquo;{comm.patientReply}&rdquo;</p>
                      {comm.intent && (
                        <div className="pt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="text-slate-500">Classified Intent:</span>
                          <span className="font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase text-[10px]">
                            {comm.intent}
                          </span>
                          <span className="text-slate-400">
                            Confidence: {Math.round((comm.intentConfidence || 0.95) * 100)}%
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
