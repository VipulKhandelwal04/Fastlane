import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * Supplier support tickets — the tickets a supplier has raised, keyed by their
 * application ref. Read on the supplier's Support screen (list of their tickets)
 * and appended to when they raise a new one (the "Raise ticket" form, or a rate-
 * card "Request a revision"). Persisted to localStorage so raised tickets survive
 * navigation and refresh. Seeded with a couple of tickets per demo vendor so each
 * supplier's Support screen has history out of the box.
 */

export type TicketStatus = 'open' | 'in_progress' | 'resolved';
export type TicketPriority = 'low' | 'medium' | 'high';

export interface SupportTicket {
  id: string; // e.g. TKT-4093
  ref: string; // supplier application ref this ticket belongs to
  subject: string;
  category: string; // human label, e.g. "Rate card revision"
  priority: TicketPriority;
  status: TicketStatus;
  team: string; // routed team, e.g. Sourcing, IT/Security, Support
  createdAt: string;
  lastUpdate: string;
}

const STORAGE_KEY = 'nw-support-tickets';

// Demo history so every vendor's Support screen has tickets to show.
const SEED_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-4093',
    ref: 'APP-2024-08841', // GlobeTrek
    subject: 'Rate card revision — structural steel fabrication',
    category: 'Rate card revision',
    priority: 'high',
    status: 'in_progress',
    team: 'Sourcing',
    createdAt: 'Nov 06, 2024',
    lastUpdate: 'Sourcing is reviewing the proposed rate.',
  },
  {
    id: 'TKT-3981',
    ref: 'APP-2024-08841', // GlobeTrek
    subject: 'Which IFSC should we use for our Mumbai branch?',
    category: 'Data clarification',
    priority: 'low',
    status: 'resolved',
    team: 'Support',
    createdAt: 'Nov 03, 2024',
    lastUpdate: 'Resolved — use the branch IFSC printed on your cheque.',
  },
  {
    id: 'TKT-4110',
    ref: 'APP-2024-08924', // Contoso
    subject: 'Clarification on the incorporation document re-upload',
    category: 'Process question',
    priority: 'medium',
    status: 'open',
    team: 'IT/Security',
    createdAt: 'Nov 05, 2024',
    lastUpdate: 'Awaiting a response from IT/Security.',
  },
  {
    id: 'TKT-4125',
    ref: 'APP-2024-08972', // Aster
    subject: 'GSTIN is not fetching our company details',
    category: 'Technical issue',
    priority: 'medium',
    status: 'resolved',
    team: 'Support',
    createdAt: 'Nov 08, 2024',
    lastUpdate: 'Resolved — GSTIN reformatted and the fetch succeeded.',
  },
  {
    id: 'TKT-2874',
    ref: 'APP-2024-08815', // TechNova
    subject: 'Update our registered bank account',
    category: 'Data clarification',
    priority: 'low',
    status: 'resolved',
    team: 'Support',
    createdAt: 'Oct 20, 2024',
    lastUpdate: 'Resolved — banking details updated.',
  },
];

function load(): SupportTicket[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_TICKETS;
    return JSON.parse(raw) as SupportTicket[];
  } catch {
    return SEED_TICKETS;
  }
}

/** Fields a supplier fills in when raising a ticket. */
export interface NewTicket {
  ref: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  team?: string;
}

interface SupportTicketsContextValue {
  tickets: SupportTicket[];
  /** Tickets for one application ref, newest first. */
  ticketsFor: (ref: string) => SupportTicket[];
  /** Raise a new ticket; returns the created ticket (id assigned). */
  raiseTicket: (t: NewTicket) => SupportTicket;
}

const SupportTicketsContext = createContext<SupportTicketsContextValue | null>(null);

export function SupportTicketsProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    typeof localStorage !== 'undefined' ? load() : SEED_TICKETS,
  );

  const persist = (next: SupportTicket[]) => {
    setTickets(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage may be unavailable; still works in-session */
    }
  };

  const raiseTicket = (t: NewTicket): SupportTicket => {
    const created: SupportTicket = {
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      ref: t.ref,
      subject: t.subject.trim() || 'Support request',
      category: t.category,
      priority: t.priority,
      status: 'open',
      team: t.team ?? 'Support',
      createdAt: 'Just now',
      lastUpdate: 'Received — a Northwind agent will respond shortly.',
    };
    persist([created, ...tickets]);
    return created;
  };

  const value: SupportTicketsContextValue = {
    tickets,
    ticketsFor: (ref) => tickets.filter((t) => t.ref === ref),
    raiseTicket,
  };

  return <SupportTicketsContext.Provider value={value}>{children}</SupportTicketsContext.Provider>;
}

export function useSupportTickets(): SupportTicketsContextValue {
  const ctx = useContext(SupportTicketsContext);
  if (!ctx) throw new Error('useSupportTickets must be used within a SupportTicketsProvider');
  return ctx;
}
