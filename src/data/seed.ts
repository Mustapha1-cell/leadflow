import type { Agent, Lead, LeadEvent, LeadSource, LeadStatus } from '../types';
import { dateOffset } from '../lib/dates';
export const agents: Agent[] = [
  { id: 'owner', name: 'Tunde Bakare', avatar: 'TB', role: 'owner' },
  { id: 'amaka', name: 'Amaka Okafor', avatar: 'AO', role: 'agent' },
  { id: 'chidi', name: 'Chidi Eze', avatar: 'CE', role: 'agent' },
  { id: 'zainab', name: 'Zainab Bello', avatar: 'ZB', role: 'agent' },
  { id: 'kunle', name: 'Kunle Adebayo', avatar: 'KA', role: 'agent' },
];
const names = [
  'Amina Yusuf',
  'Emeka Nwosu',
  'Folake Adeyemi',
  'Ibrahim Musa',
  'Ngozi Okeke',
  'Samuel Okon',
  'Kemi Balogun',
  'Tobi Akinola',
  'Hauwa Abdullahi',
  'Chukwuemeka Obi',
  'Bisi Afolayan',
  'Musa Ibrahim',
  'Adaeze Nnamdi',
  'Yusuf Lawal',
  'Feyi Johnson',
  'Obinna Umeh',
  'Fatima Sani',
  'Dayo Oladipo',
  'Ifunanya Nwachukwu',
  'Sola Ajayi',
  'Maryam Garba',
  'Oluwaseun Bello',
  'Chiamaka Ibe',
  'Abdulrahman Aliyu',
  'Tomiwa George',
  'Grace Ekanem',
  'Babatunde Fashola',
  'Ruth Nkem',
  'David Ojo',
  'Lara Ogunleye',
  'Peter Ekong',
  'Aisha Danjuma',
  'John Udo',
  'Nneka Okoro',
  'Opeyemi Adebisi',
  'Bala Shehu',
  'Efe Williams',
  'Yewande Akin',
  'Victor Chukwu',
  'Mariam Tijani',
  'Femi Ojo',
  'Esther Abiola',
  'Abubakar Umar',
  'Ifeoma Nnadi',
  'Kola Olumide',
  'Precious James',
  'Sadiq Ahmed',
  'Bukola Lawal',
  'Michael Nwachukwu',
  'Deborah Etim',
  'Olamide Ajayi',
  'Rashida Mohammed',
  'Nnamdi Kalu',
  'Tosin Adesanya',
  'Aliyu Salisu',
  'Chisom Okafor',
  'Oluchi Daniel',
  'Kayode Fashina',
  'Amina Bello',
  'Ebuka Obi',
];
const props = [
  '3-bed duplex, Lekki Phase 1',
  '2-bed flat, Yaba',
  '4-bed terrace, Ikeja GRA',
  'Land – 600sqm, Ibeju-Lekki',
  'Office space, Victoria Island',
  'Self-contain, Surulere',
  '3-bed apartment, Maitama',
  '2-bed flat, Gwarinpa',
];
const sources: LeadSource[] = [
  'WhatsApp',
  'WhatsApp',
  'WhatsApp',
  'Instagram',
  'Instagram',
  'Referral',
  'Referral',
  'Phone call',
  'Website',
  'Walk-in',
];
const phones = ['+234 803', '+234 809', '0805', '0812', '0703', '0906', '+234 812', '0802'];
const agentAssignmentByLeadName: Record<string, Agent['id']> = {
  'Ngozi Okeke': 'chidi',
  'Feyi Johnson': 'kunle',
  'Babatunde Fashola': 'amaka',
  'Precious James': 'chidi',
  'Amina Bello': 'kunle',
};
const reportingMonthFollowUpIndexes = new Set([24, 28, 32, 36, 40]);
const dateInPreviousMonth = (day: number) => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - 1);
  date.setDate(day);
  date.setHours(12, 0, 0, 0);
  return date.toISOString();
};
export const leads: Lead[] = names.map((name, i) => {
  const won = i < 10,
    lost = i >= 10 && i < 18;
  const follow =
    i >= 18 && i < 24 ? 0 : i >= 24 && i < 32 ? -(i - 23) : i < 44 ? (i % 12) + 1 : undefined;
  const dateReceived = dateOffset(-((i * 7) % 90));
  const status: LeadStatus = won
    ? 'Won'
    : lost
      ? 'Lost'
      : i % 4 < 2
        ? 'New'
        : i % 4 === 2
          ? 'Interested'
          : 'Meeting Booked';
  return {
    id: `lead-${i + 1}`,
    name,
    phone: `${phones[i % phones.length]} ${String(1000000 + i * 7919).slice(0, 7)}`,
    source: sources[i % sources.length],
    property: props[i % props.length],
    budget: [145000000, 85000000, 245000000, 52000000, 12000000, 3500000, 120000000, 68000000][
      i % 8
    ],
    status,
    dateReceived,
    agentId: agentAssignmentByLeadName[name] ?? agents[1 + (i % 4)].id,
    notes: [
      'Prefers an evening call after work.',
      'Relocating with family; requested a viewing this week.',
      'Discussed payment plan and neighborhood access.',
      'Referred by a past client; follow up after site visit.',
    ][i % 4],
    lastContactDate: i % 3 ? dateOffset(-Math.min(1 + ((i * 11) % 29), (i * 7) % 90)) : undefined,
    nextFollowUpDate: follow !== undefined ? dateOffset(follow) : undefined,
    ...(won
      ? {
          saleValue: [65000000, 75000000, 80000000, 70000000][i % 4],
          closedAt: dateOffset(-Math.max(1, (i * 5) % 60)),
        }
      : {}),
    ...(lost
      ? {
          lostReason: [
            'Budget mismatch',
            'Chose another property',
            'Unreachable after several attempts',
            'Timeline postponed',
          ][i % 4],
          closedAt: dateOffset(-Math.max(1, (i * 5) % 60)),
        }
      : {}),
  };
});
export const events: LeadEvent[] = leads
  .flatMap((l, i): LeadEvent[] => [
    {
      id: `event-${i}-created`,
      leadId: l.id,
      type: 'lead_created',
      at: l.dateReceived,
      agentId: l.agentId,
    },
    ...(l.status !== 'New'
      ? [
          {
            id: `event-${i}-touch`,
            leadId: l.id,
            type: (l.status === 'Won'
              ? 'won'
              : l.status === 'Lost'
                ? 'lost'
                : l.status === 'Meeting Booked'
                  ? 'meeting_booked'
                  : 'interested') as LeadEvent['type'],
            at: l.closedAt ?? l.lastContactDate ?? l.dateReceived,
            agentId: l.agentId,
          },
        ]
      : []),
    ...(l.nextFollowUpDate
      ? [
          {
            id: `event-${i}-followup-scheduled`,
            leadId: l.id,
            type: 'followup_scheduled' as const,
            at: l.lastContactDate ?? l.dateReceived,
            agentId: l.agentId,
            meta: { scheduledFor: l.nextFollowUpDate },
          },
        ]
      : []),
    ...(reportingMonthFollowUpIndexes.has(i)
      ? [
          {
            id: `event-${i}-reporting-followup`,
            leadId: l.id,
            type: 'followup_scheduled' as const,
            at: l.lastContactDate ?? l.dateReceived,
            agentId: l.agentId,
            meta: { scheduledFor: dateInPreviousMonth(10 + (i - 24) / 4) },
          },
        ]
      : []),
  ])
  .sort((a, b) => b.at.localeCompare(a.at));
