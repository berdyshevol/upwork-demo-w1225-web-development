export type Division = 'Mitigation' | 'Reconstruction' | 'Roofing' | 'Remodel';
export const DIVISIONS: Division[] = ['Mitigation', 'Reconstruction', 'Roofing', 'Remodel'];

export type Role = 'PM' | 'Coordinator';

export interface Staff {
  initials: string;
  name: string;
  email: string;
  role: Role;
}

export interface Customer {
  id: string;
  name: string;
  address: string;
}

/** One row of the PULSE Pipeline sheet, plus the four added columns. */
export interface Job {
  projectId: string;
  customerId: string;
  jobName: string;
  division: Division;
  carrier: string;
  pm: string;
  coordinator: string;
  status: string;
  dateRec: string;
  inspected: string | null;
  estSent: string | null;
  contractDate: string | null;
  start: string | null;
  complete: string | null;
  estimate: number | null;
  contract: number | null;
  invoiceDate: string | null;
  invoiceAmt: number | null;
  paidDate: string | null;
}

export type RuleId = 'inspEst' | 'estContract' | 'contractStart' | 'duration' | 'arUnpaid';

export interface Rule {
  id: RuleId;
  label: string;
  from: keyof Job;
  to: keyof Job;
  fromLabel: string;
  toLabel: string;
  thresholdDays: number;
  routeTo: Role;
}

export interface Alert {
  id: string;
  ruleId: RuleId;
  ruleLabel: string;
  projectId: string;
  job: Job;
  days: number;
  thresholdDays: number;
  routeTo: Role;
  recipient: Staff;
}
