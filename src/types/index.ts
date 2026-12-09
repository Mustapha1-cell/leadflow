export type Role = 'owner' | 'agent';
export type DisplayCurrency = 'NGN' | 'USD' | 'EUR' | 'GBP';
export interface Agent {
  id: string;
  name: string;
  avatar: string;
  role: Role;
}
export type LeadStatus = 'New' | 'Interested' | 'Meeting Booked' | 'Won' | 'Lost';
export type LeadSource =
  'WhatsApp' | 'Instagram' | 'Phone call' | 'Referral' | 'Website' | 'Walk-in';
export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  source: LeadSource;
  property?: string;
  budget?: number;
  status: LeadStatus;
  dateReceived: string;
  lastContactDate?: string;
  nextFollowUpDate?: string;
  notes?: string;
  agentId: string;
  saleValue?: number;
  closedAt?: string;
  lostReason?: string;
}
export type EventType =
  | 'lead_created'
  | 'lead_updated'
  | 'lead_removed'
  | 'assigned'
  | 'contacted'
  | 'interested'
  | 'meeting_booked'
  | 'meeting_completed'
  | 'followup_scheduled'
  | 'followup_completed'
  | 'followup_outcome'
  | 'won'
  | 'lost';
export interface LeadEvent {
  id: string;
  leadId: string;
  type: EventType;
  at: string;
  agentId: string;
  meta?: Record<string, string | number>;
}
