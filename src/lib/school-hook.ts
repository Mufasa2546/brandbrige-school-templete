import type { School } from "./tenant";
import type { TenantContext } from "./tenant.functions";
import { useTenantContext } from "./tenant-context";

function rootLoaderData(): Partial<TenantContext> {
  // Called from client-only React components; safe in TSS context.
  // We can't call useRouter at module scope, so this is a helper used inside hooks below.
  throw new Error("rootLoaderData should not be called directly");
}
void rootLoaderData;

/** Get the resolved tenant context (platform vs school) from the __root loader. */
export function useTenant(): TenantContext {
  const data = useTenantContext();
  return {
    platform: !!data.platform,
    school: data.school ?? null,
    host: data.host ?? null,
    error: data.error ?? null,
  };
}

export { useTenantContext };

/** Return the current school or null when on the Brandbridge platform host. */
export function useSchoolOptional(): School | null {
  return useTenant().school;
}

/**
 * Get the current tenant school from the __root loader.
 * Throws when called on the platform host — use `useSchoolOptional()` in
 * components that can render on either host.
 */
export function useSchool(): School {
  const school = useSchoolOptional();
  if (!school) throw new Error("useSchool called on platform host (no tenant). Use useSchoolOptional().");
  return school;
}
