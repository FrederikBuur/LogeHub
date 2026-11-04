import createClient, { type Middleware } from "openapi-fetch";
import { config } from "../lib/config";
import { supabase } from "../lib/supabase";
import type { components, paths } from "./schema";

export type MemberResponse = components["schemas"]["MemberResponse"];

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      request.headers.set("Authorization", `Bearer ${token}`);
    }
    return request;
  },
};

/** Typed client generated from the API's OpenAPI document. */
export const api = createClient<paths>({ baseUrl: config.apiBaseUrl });
api.use(authMiddleware);
