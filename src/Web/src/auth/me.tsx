import { createContext, createResource, useContext, type ParentProps, type Resource } from "solid-js";
import { api, type MemberResponse } from "../api/client";
import { session } from "./session";

interface MeContextValue {
  me: Resource<MemberResponse>;
  setMe: (member: MemberResponse) => void;
}

const MeContext = createContext<MeContextValue>();

/** Registers the logged-in user as a member (PUT /api/me) and shares the result. */
export function MeProvider(props: ParentProps) {
  const [me, { mutate }] = createResource(
    () => session()?.user.id,
    async () => {
      const { data, error } = await api.PUT("/api/me", { body: {} });
      if (error) {
        throw error;
      }
      return data;
    },
  );

  return <MeContext.Provider value={{ me, setMe: (member) => mutate(member) }}>{props.children}</MeContext.Provider>;
}

export function useMe(): MeContextValue {
  const context = useContext(MeContext);
  if (!context) {
    throw new Error("useMe must be used inside MeProvider.");
  }
  return context;
}
