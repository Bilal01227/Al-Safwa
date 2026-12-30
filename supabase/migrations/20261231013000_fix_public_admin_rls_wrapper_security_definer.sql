-- Keep the public RLS helper callable without granting client roles USAGE on the private schema.
-- The private.is_admin() function remains the only source of the admin decision.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT private.is_admin();
$function$;
