import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import {protectResponse, errorResponse} from '../lib/security';

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const path=new URL(request.url).pathname.replace(/\/+$/,'');
    const methods:Record<string,string[]>={'/api/leads':['GET','POST','PATCH'],'/api/orders':['POST'],'/api/telegram':['GET','POST'],'/api/form-token':['GET']};
    const allowed=methods[path]||['GET','HEAD'];
    if(!allowed.includes(request.method))return protectResponse(request,new Response('Метод не поддерживается.',{status:405,headers:{Allow:allowed.join(', ')}}));
    if(request.headers.has('next-action')||path==='/_next/image')return protectResponse(request,new Response('Не найдено.',{status:404}));
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    try {
      const response=await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
      return protectResponse(request,response);
    }catch{return protectResponse(request,errorResponse(new Error('unavailable')));}
  },
};

export default worker;
