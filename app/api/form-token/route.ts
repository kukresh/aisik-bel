import {issueChallenge} from '../../../lib/bot-guard';
import {errorResponse} from '../../../lib/security';
export const dynamic='force-dynamic';
export async function GET(r:Request){try{return await issueChallenge(r);}catch(e){return errorResponse(e);}}
