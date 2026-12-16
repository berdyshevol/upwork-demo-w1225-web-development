import { offset } from './dates';
import type { Customer, Division, Job, Staff } from './types';

/*
 * Seed rows mirror the PULSE Pipeline sheet: Division, Job Name, Carrier/TPA,
 * PM, Status, Date Rec'd, Inspected, Est. Sent, Estimate $, Contract $, Start,
 * Complete, Project ID — plus the added Coordinator, Invoice Date, Invoice $
 * and Paid Date columns.
 *
 * In production these rows come from the Excel workbook in OneDrive/SharePoint
 * through Microsoft Graph, with the same app registration used for sendMail:
 *
 *   GET https://graph.microsoft.com/v1.0/drives/{drive-id}/items/{item-id}
 *       /workbook/worksheets('Pipeline')/usedRange(valuesOnly=true)
 *
 * Each returned row maps column-for-column onto `Job` below; the rules engine
 * does not care where the rows came from.
 */

export const STAFF: Staff[] = [
  { initials: 'CH', name: 'Carlos Hernandez', email: 'carlos.h@example.com', role: 'PM' },
  { initials: 'MR', name: 'Maria Ruiz', email: 'maria.r@example.com', role: 'PM' },
  { initials: 'DT', name: 'Dan Thompson', email: 'dan.t@example.com', role: 'PM' },
  { initials: 'JB', name: 'Jenna Brooks', email: 'jenna.b@example.com', role: 'PM' },
  { initials: 'KP', name: 'Kevin Patel', email: 'kevin.p@example.com', role: 'PM' },
  { initials: 'CHL', name: 'Chris Hale', email: 'chris.h@example.com', role: 'Coordinator' },
  { initials: 'AL', name: 'Amy Lin', email: 'amy.l@example.com', role: 'Coordinator' },
  { initials: 'RS', name: 'Rosa Santos', email: 'rosa.s@example.com', role: 'Coordinator' },
];

export const PMS = STAFF.filter((s) => s.role === 'PM');

export function staffBy(initials: string): Staff {
  const s = STAFF.find((x) => x.initials === initials);
  if (!s) throw new Error(`Unknown staff ${initials}`);
  return s;
}

export const CUSTOMERS: Customer[] = [
  { id: 'c-garcia', name: 'Garcia Residence', address: '1418 Willow Bend Dr, Plano TX' },
  { id: 'c-okafor', name: 'Okafor Residence', address: '220 Ridgecrest Ln, Frisco TX' },
  { id: 'c-patel', name: 'Patel Family', address: '9 Harbor Point Ct, Rockwall TX' },
  { id: 'c-whitman', name: 'Whitman Dental Office', address: '3300 Preston Rd #140, Dallas TX' },
  { id: 'c-nguyen', name: 'Nguyen Residence', address: '506 Elm Hollow, Allen TX' },
  { id: 'c-baker', name: 'Baker Townhomes HOA', address: '12 Baker Commons, Richardson TX' },
  { id: 'c-ross', name: 'Ross Residence', address: '7712 Saddle Ridge, McKinney TX' },
  { id: 'c-lopez', name: 'Lopez Residence', address: '41 Cedar Trace, Wylie TX' },
  { id: 'c-hart', name: 'Hart Residence', address: '1880 Meadowlark Ln, Garland TX' },
  { id: 'c-kim', name: 'Kim Residence', address: '615 Brookhaven Ct, Carrollton TX' },
  { id: 'c-stone', name: 'Stonegate Apartments', address: '4200 Stonegate Blvd, Irving TX' },
  { id: 'c-moore', name: 'Moore Residence', address: '93 Lakeview Dr, Rowlett TX' },
  { id: 'c-ellis', name: 'Ellis Residence', address: '2207 Pecan St, Mesquite TX' },
  { id: 'c-shah', name: 'Shah Residence', address: '318 Sunflower Way, Frisco TX' },
  { id: 'c-turner', name: 'Turner Residence', address: '7 Oak Glen, Sachse TX' },
  { id: 'c-reyes', name: 'Reyes Residence', address: '1102 Prairie View, Murphy TX' },
  { id: 'c-church', name: 'Grace Fellowship Church', address: '500 N Main St, Lewisville TX' },
  { id: 'c-avery', name: 'Avery Residence', address: '84 Juniper Ct, Lucas TX' },
];

type D = number | null;
// [projectId, customerId, jobName, division, carrier, pm, coord,
//  rec, insp, est, contract, start, complete, estimate$, contract$, invoice, invoice$, paid]
type Row = [string, string, string, Division, string, string, string, D, D, D, D, D, D, number | null, number | null, D, number | null, D];

// Day offsets relative to AS_OF (negative = days before). Chosen so every rule fires.
const ROWS: Row[] = [
  ['MIT-24101', 'c-garcia', 'Garcia – Kitchen Water Loss', 'Mitigation', 'State Farm', 'MR', 'AL', -120, -119, -117, -116, -116, -105, 8400, 8400, -100, 8400, -70],
  ['REC-24102', 'c-garcia', 'Garcia – Kitchen Rebuild', 'Reconstruction', 'State Farm', 'DT', 'AL', -100, -98, -80, -60, -55, null, 64200, 61850, null, null, null],
  ['ROF-24103', 'c-okafor', 'Okafor – Hail Roof Replacement', 'Roofing', 'Allstate', 'CH', 'CHL', -15, -12, null, null, null, null, null, null, null, null, null],
  ['ROF-24104', 'c-ross', 'Ross – Wind Damage Reroof', 'Roofing', 'USAA', 'CH', 'CHL', -40, -38, -35, -30, -25, -20, 18900, 18900, -18, 18900, null],
  ['ROF-24105', 'c-patel', 'Patel – Shingle Replacement', 'Roofing', 'Travelers', 'CH', 'AL', -30, -28, -10, null, null, null, 22400, null, null, null, null],
  ['ROF-24106', 'c-lopez', 'Lopez – Storm Roof & Gutters', 'Roofing', 'Farmers', 'JB', 'CHL', -60, -58, -50, -45, null, null, 26750, 26100, null, null, null],
  ['MIT-24107', 'c-nguyen', 'Nguyen – Basement Flood Dry-out', 'Mitigation', 'Crawford TPA', 'MR', 'RS', -5, -4, null, null, null, null, null, null, null, null, null],
  ['MIT-24108', 'c-stone', 'Stonegate Bldg C – Sprinkler Break', 'Mitigation', 'Sedgwick TPA', 'KP', 'RS', -200, -199, -198, -197, -197, -190, 31200, 31200, -185, 31200, null],
  ['REC-24109', 'c-hart', 'Hart – Fire Rebuild, Garage', 'Reconstruction', 'Liberty Mutual', 'DT', 'AL', -90, -88, -70, null, null, null, 48300, null, null, null, null],
  ['REM-24110', 'c-whitman', 'Whitman Dental – Lobby Remodel', 'Remodel', 'Retail (no carrier)', 'JB', 'RS', -50, -45, -20, null, null, null, 39500, null, null, null, null],
  ['REM-24111', 'c-kim', 'Kim – Primary Bath Remodel', 'Remodel', 'Retail (no carrier)', 'KP', 'CHL', -25, -21, -9, null, null, null, 27800, null, null, null, null],
  ['REC-24112', 'c-baker', 'Baker HOA – Unit 4 Drywall & Paint', 'Reconstruction', 'Crawford TPA', 'MR', 'AL', -140, -138, -130, -124, -118, -84, 15600, 15600, -75, 15600, null],
  ['ROF-24113', 'c-moore', 'Moore – Roof Replacement', 'Roofing', 'State Farm', 'KP', 'CHL', -80, -78, -72, -66, -55, -48, 21300, 21300, -40, 21300, null],
  ['MIT-24114', 'c-ellis', 'Ellis – Laundry Supply Line Leak', 'Mitigation', 'Allstate', 'CH', 'RS', -75, -74, -72, -71, -71, -60, 6900, 6900, -50, 6900, null],
  ['REM-24115', 'c-shah', 'Shah – Kitchen Remodel', 'Remodel', 'Retail (no carrier)', 'DT', 'RS', -130, -126, -112, -100, -80, null, 58800, 57400, null, null, null],
  ['REC-24116', 'c-turner', 'Turner – Ceiling & Insulation', 'Reconstruction', 'USAA', 'JB', 'AL', -30, -28, -18, -5, null, null, 12450, 12450, null, null, null],
  ['ROF-24117', 'c-reyes', 'Reyes – Roof Repair', 'Roofing', 'Farmers', 'MR', 'CHL', -110, -108, -104, -98, -92, -88, 7800, 7800, -86, 7800, -60],
  ['REM-24118', 'c-avery', 'Avery – Basement Finish', 'Remodel', 'Retail (no carrier)', 'CH', 'AL', -160, -155, -140, -128, -115, -70, 46200, 46900, -66, 46900, -40],
  ['MIT-24119', 'c-church', 'Grace Fellowship – Fellowship Hall Flood', 'Mitigation', 'Church Mutual', 'DT', 'RS', -95, -95, -93, -92, -92, -80, 19400, 19400, -78, 19400, -50],
  ['REC-24120', 'c-nguyen', 'Nguyen – Basement Rebuild', 'Reconstruction', 'Crawford TPA', 'KP', 'AL', -12, -9, null, null, null, null, null, null, null, null, null],
  ['ROF-24121', 'c-hart', 'Hart – Fire Damage Reroof', 'Roofing', 'Liberty Mutual', 'DT', 'CHL', -70, -66, -52, -30, -12, null, 24600, 24600, null, null, null],
  ['REM-24122', 'c-patel', 'Patel – Laundry Room Remodel', 'Remodel', 'Retail (no carrier)', 'MR', 'RS', -60, -57, -48, -40, -32, -14, 11900, 11900, -10, 11900, null],
  ['MIT-24123', 'c-baker', 'Baker HOA – Unit 7 Mold Remediation', 'Mitigation', 'Crawford TPA', 'JB', 'AL', -140, -139, -136, -134, -133, -120, 9700, 9700, -95, 9700, null],
  ['ROF-24124', 'c-shah', 'Shah – Hail Inspection', 'Roofing', 'Travelers', 'JB', 'CHL', -2, null, null, null, null, null, null, null, null, null, null],
  ['REC-24125', 'c-ellis', 'Ellis – Laundry Room Rebuild', 'Reconstruction', 'Allstate', 'CH', 'RS', -58, -55, -45, -20, null, null, 9300, 9300, null, null, null],
];

export const STATUSES = [
  '1 - Received',
  '2 - Inspected',
  '3 - Estimate Sent',
  '4 - Contracted',
  '5 - In Production',
  '6 - Complete',
  '7 - Invoiced',
  '8 - Paid',
  '9 - Closed',
] as const;

function statusOf(j: Omit<Job, 'status'>): string {
  if (j.paidDate) return STATUSES[7];
  if (j.invoiceDate) return STATUSES[6];
  if (j.complete) return STATUSES[5];
  if (j.start) return STATUSES[4];
  if (j.contractDate) return STATUSES[3];
  if (j.estSent) return STATUSES[2];
  if (j.inspected) return STATUSES[1];
  return STATUSES[0];
}

const o = (d: D) => (d == null ? null : offset(d));

export const JOBS: Job[] = ROWS.map((r) => {
  const base = {
    projectId: r[0],
    customerId: r[1],
    jobName: r[2],
    division: r[3],
    carrier: r[4],
    pm: r[5],
    coordinator: r[6],
    dateRec: offset(r[7] as number),
    inspected: o(r[8]),
    estSent: o(r[9]),
    contractDate: o(r[10]),
    start: o(r[11]),
    complete: o(r[12]),
    estimate: r[13],
    contract: r[14],
    invoiceDate: o(r[15]),
    invoiceAmt: r[16],
    paidDate: o(r[17]),
  };
  return { ...base, status: statusOf(base) };
});

export function customerBy(id: string): Customer | undefined {
  return CUSTOMERS.find((c) => c.id === id);
}
