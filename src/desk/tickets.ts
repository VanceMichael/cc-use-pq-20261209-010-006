import { checkNumber, EvidenceError } from '../media/bytes.js';
import { fingerprint } from '../review/catalogue.js';
import type { Review } from '../review/decision.js';
import { arrangeShelf } from '../review/shelves.js';
import { detectChange } from './proof.js';

export interface TicketSlot {
  position:number;
  product:string;
  revision:string;
  image:string;
  checksum:string;
  origin:string;
  purpose:string;
  label:string|null;
}

export function issueTicket(report:Review,input:unknown) {
  const shelf=arrangeShelf(report,input);
  const slots:TicketSlot[]=[];
  for (const decision of shelf.decisions) {
    if (!decision.listed) {
      throw new EvidenceError('conflict',`product ${decision.id} cannot display on ${shelf.outlet}: ${decision.gaps.join('; ')}`);
    }
    for (const asset of decision.assets) {
      slots.push({position:slots.length,product:decision.id,revision:decision.revision,image:asset.id,
        checksum:asset.checksum,origin:asset.origin,purpose:asset.purpose,label:asset.label});
    }
  }
  const body={collection:report.collection,outlet:shelf.outlet,reviewed:shelf.source,
    selection:shelf.selection,channel:shelf.channel,slots};
  return {...body,seal:fingerprint(body)};
}

export function confirmTicket(report:Review,value:unknown) {
  if (!value || typeof value!=='object' || Array.isArray(value) || !('channel' in value) ||
      !('slots' in value) || !Array.isArray(value.slots) || !('seal' in value) || typeof value.seal!=='string') {
    throw new EvidenceError('input','display ticket lacks expected fields');
  }
  checkNumber(value.slots.length,'ticket slots',0,96);
  const rebuilt=issueTicket(report,value.channel);
  if (rebuilt.seal!==value.seal) {
    return {ok:false,source:report.source,difference:'ticket.seal'};
  }
  const difference=detectChange(rebuilt,value,'ticket');
  return {ok:difference===null,source:report.source,difference};
}
