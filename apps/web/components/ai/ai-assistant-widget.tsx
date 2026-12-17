'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, X, ChevronRight, AlertCircle, Stethoscope, Pill, Bed, DollarSign } from 'lucide-react';
import { AiAssistantService, type AssistantMessage, type AssistantDataOverrides } from '@/lib/ai-assistant-service';
import { demoStore } from '@/lib/demo-store';
import { hospitalApi, IS_DEMO_MODE } from '@/lib/api';

interface AiAssistantWidgetProps {
  onNavigateTab?: (tab: string) => void;
}

export function AiAssistantWidget({ onNavigateTab }: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [currentUser, setCurrentUser] = useState<{ name: string; role: string }>({
    name: 'Hospital User',
    role: 'STAFF'
  });
  const [liveData, setLiveData] = useState<AssistantDataOverrides | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedName = localStorage.getItem('userName');
      const storedRole = localStorage.getItem('userRole');
      if (storedName && storedRole) {
        setCurrentUser({ name: storedName, role: storedRole });
      } else {
        const demoUser = demoStore.getCurrentUser();
        if (demoUser) {
          setCurrentUser({ name: demoUser.name, role: demoUser.role });
        }
      }

      const handleExternalOpen = () => setIsOpen(true);
      window.addEventListener('hope:open-ai-assistant', handleExternalOpen);
      return () => {
        window.removeEventListener('hope:open-ai-assistant', handleExternalOpen);
      };
    }
  }, []);

  useEffect(() => {
    if (isOpen && !liveData && !isLoadingData && !IS_DEMO_MODE) {
      setIsLoadingData(true);
      Promise.allSettled([
        hospitalApi.medicines(),
        hospitalApi.doctors(),
        hospitalApi.wards(),
        hospitalApi.appointments(),
        hospitalApi.invoices()
      ]).then(([meds, docs, wards, appts, invs]) => {
        setLiveData({
          medicines: meds.status === 'fulfilled' ? meds.value : undefined,
          doctors: docs.status === 'fulfilled' ? docs.value : undefined,
          wards: wards.status === 'fulfilled' ? wards.value : undefined,
          appointments: appts.status === 'fulfilled' ? appts.value : undefined,
          invoices: invs.status === 'fulfilled' ? invs.value : undefined
        });
        setIsLoadingData(false);
      }).catch(() => {
        setIsLoadingData(false);
      });
    }
  }, [isOpen, liveData, isLoadingData]);

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      content: 'Welcome to **HOPE Hospital AI Assistant**. Ask about medicine formulations, doctor OPD availability, ICU/Ward bed counts, pharmacy stock, or billing summaries.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      category: 'general'
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query) return;

    const userMsg: AssistantMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = AiAssistantService.processQuery(query, currentUser.role, liveData || undefined);
      const assistantMsg: AssistantMessage = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        category: response.category,
        relatedData: response.structuredData || response.data
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 450);
  };

  const sampleQuestions = [
    { label: 'Paracetamol medicines?', query: 'Which medicines contain paracetamol?', icon: Pill },
    { label: 'Available cardiologists?', query: 'Which cardiologists are available today?', icon: Stethoscope },
    { label: 'ICU bed availability?', query: 'How many beds are available in ICU?', icon: Bed },
    { label: 'Unpaid billing?', query: 'What is the status of pending unpaid invoices?', icon: DollarSign },
    { label: 'Augmentin composition?', query: 'What is the composition of Augmentin?', icon: Pill },
    { label: 'Expiring medicines?', query: 'Which medicines are approaching expiry?', icon: AlertCircle }
  ];

  return (
    <>
      {/* Compact, Non-Obstructive Corner Launcher */}
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          title={isOpen ? 'Close AI Assistant' : 'Ask AI Assistant'}
          className={`h-11 w-11 rounded-full shadow-md border flex items-center justify-center transition ${
            isOpen
              ? 'bg-[#263548] border-[#263548] text-white hover:bg-slate-900'
              : 'bg-[#2457A7] border-[#1d4685] text-white hover:bg-[#1d4685]'
          }`}
          aria-label="Toggle AI Assistant"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
        </button>
      </div>

      {/* Assistant Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 right-4 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[600px] h-[78vh] bg-white rounded-xl shadow-xl border border-slate-200 flex flex-col z-50 overflow-hidden">
          {/* Header */}
          <div className="bg-[#2457A7] text-white px-4 py-3 flex items-center justify-between border-b border-[#1d4685]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-white">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">HOPE AI Assistant</h3>
                  <span className="px-1.5 py-0.5 text-[10px] font-medium bg-white/15 text-white rounded">
                    {IS_DEMO_MODE ? 'DEMO' : 'LIVE'}
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 mt-0.5">
                  Session: {currentUser.name} ({currentUser.role})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 text-blue-100 hover:text-white hover:bg-white/10 rounded transition"
              aria-label="Close AI Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#2457A7] text-white'
                      : 'bg-white text-[#263548] border border-slate-200'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 border-b border-slate-100 pb-1">
                      <span className="font-medium text-[#2457A7]">Clinical Assistant</span>
                      <span>{msg.timestamp}</span>
                    </div>
                  )}

                  <div className="whitespace-pre-wrap font-sans">
                    {msg.content.split('**').map((part: string, index: number) =>
                      index % 2 === 1 ? (
                        <strong key={index} className={msg.role === 'user' ? 'text-white font-semibold' : 'text-[#2457A7] font-semibold'}>
                          {part}
                        </strong>
                      ) : (
                        part
                      )
                    )}
                  </div>

                  {msg.role === 'assistant' && msg.category === 'MEDICINE' && (
                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Hospital Formulary</span>
                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateTab('pharmacy');
                            setIsOpen(false);
                          }}
                          className="text-[#2457A7] font-semibold hover:underline flex items-center gap-0.5"
                        >
                          View Pharmacy <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.category === 'DOCTOR' && onNavigateTab && (
                    <div className="mt-2 pt-2 border-t border-slate-100 flex justify-end text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateTab('appointments');
                          setIsOpen(false);
                        }}
                        className="text-[#2A9D8F] font-semibold hover:underline flex items-center gap-0.5"
                      >
                        Book Appointment <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <span className="text-[10px] text-slate-400 mt-1 mr-1">{msg.timestamp}</span>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center space-x-1.5 bg-white border border-slate-200 px-3 py-2 rounded-lg w-16">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2457A7] animate-bounce"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#2A9D8F] animate-bounce [animation-delay:0.15s]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.3s]"></span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Query Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-200 overflow-x-auto flex gap-1.5">
            {sampleQuestions.map((sq, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSend(sq.query)}
                className="shrink-0 flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-slate-50 text-slate-700 hover:bg-[#EAF2FB] hover:text-[#2457A7] rounded border border-slate-200 transition"
              >
                <sq.icon className="w-3 h-3" />
                {sq.label}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about medicines, doctors, beds, billing..."
              className="flex-1 text-xs px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7] text-[#263548]"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!input.trim()}
              className="p-2 bg-[#2457A7] text-white rounded-md hover:bg-[#1d4685] disabled:opacity-40 transition shrink-0"
              aria-label="Send query"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
